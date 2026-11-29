import { AsyncLocalStorage } from "node:async_hooks";
import { ChatOpenAI } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import { AIMessage, HumanMessage, SystemMessage, ToolMessage, type BaseMessage } from "@langchain/core/messages";
import { z } from "zod";
import type { AgentName, DraftEvent } from "@/lib/session/events";

export type Emit = (e: DraftEvent) => void;

/** Per-request mock opt-in (`x-mock-llm` header) and model choice (`x-llm-model` header), set by `withMock`. */
const mockContext = new AsyncLocalStorage<{ mock: boolean; model?: string }>();
export const runWithMock = <T>(mock: boolean, fn: () => T, model?: string): T => mockContext.run({ mock, model }, fn);

/** The model for this request: the player's pick if any, else the server's LITELLM_MODEL. */
export const activeModel = () => mockContext.getStore()?.model ?? process.env.LITELLM_MODEL!;

/** Mock agents run only when the user opts in (header toggle) or LLM_MOCK=1 is set (tests / offline dev). */
export const isMock = () => process.env.LLM_MOCK === "1" || mockContext.getStore()?.mock === true;
/** True when real LLM credentials are present. */
export const llmKeyConfigured = () => Boolean(process.env.LITELLM_API_KEY && process.env.LITELLM_MODEL && process.env.LITELLM_BASE_URL);
export const llmConfigured = () => isMock() || llmKeyConfigured();

export const model = (opts: { temperature?: number; maxTokens?: number } = {}) =>
  new ChatOpenAI({
    model: activeModel(),
    apiKey: process.env.LITELLM_API_KEY!,
    configuration: { baseURL: process.env.LITELLM_BASE_URL },
    maxRetries: 1,
    timeout: 30_000,
    maxTokens: opts.maxTokens ?? 600,
    ...(process.env.LITELLM_SKIP_TEMPERATURE === "1" ? {} : { temperature: opts.temperature ?? 0.3 }),
  });

export type AgentTool = {
  name: string;
  description: string;
  schema: z.ZodObject<z.ZodRawShape>;
  run: (args: never) => unknown | Promise<unknown>;
};

type FinalSpec<S extends z.ZodTypeAny> = { name: string; description: string; schema: S };

export type RunAgentOptions<S extends z.ZodTypeAny> = {
  agent: AgentName;
  system: string;
  prompt: string;
  final: FinalSpec<S>;
  tools?: AgentTool[];
  emit: Emit;
  temperature?: number;
  maxTokens?: number;
  maxToolRounds?: number;
  mock: () => z.infer<S>;
  /** Tool calls to replay in mock mode so Agent Ops looks the same offline. */
  mockToolCalls?: { name: string; args: Record<string, unknown> }[];
};

/**
 * Tool-calling capabilities are learned per model (the player can pick different models), so one model's downgrade
 * never affects another.
 * - toolMode "json": the model doesn't support native tool calling; use the JSON protocol.
 * - toolChoiceMode "forced" asks the model to always call a tool (tool_choice required / a named tool). Some models
 *   (e.g. Claude Sonnet on Bedrock) only accept "auto"; we downgrade on first rejection and rely on prompting.
 */
type ToolCaps = { toolMode: "native" | "json"; toolChoiceMode: "forced" | "auto" };
const toolCaps = new Map<string, ToolCaps>();
const capsFor = (): ToolCaps => {
  const key = activeModel();
  let caps = toolCaps.get(key);
  if (!caps) {
    caps = { toolMode: process.env.LLM_TOOL_MODE === "json" ? "json" : "native", toolChoiceMode: "forced" };
    toolCaps.set(key, caps);
  }
  return caps;
};
let callCounter = 0;

const RESULT_CAP = 1200;
export function truncate(value: unknown, cap = RESULT_CAP): unknown {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (!text || text.length <= cap) return value;
  return `${text.slice(0, cap)}… [truncated]`;
}

function textOf(m: BaseMessage): string {
  const c = m.content;
  if (typeof c === "string") return c;
  if (Array.isArray(c)) return c.map((p) => (typeof p === "string" ? p : "text" in p ? String(p.text) : "")).join("");
  return "";
}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/```(?:json)?/g, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON object in model output");
  return JSON.parse(cleaned.slice(start, end + 1));
}

/** Some models stringify nested arrays/objects inside tool args. */
function coerceArgs(args: unknown): unknown {
  if (!args || typeof args !== "object" || Array.isArray(args)) return args;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(args)) {
    if (typeof v === "string" && /^\s*[[{]/.test(v)) {
      try {
        out[k] = JSON.parse(v);
        continue;
      } catch {
        /* keep string */
      }
    }
    out[k] = v;
  }
  return out;
}

function parseFinal<S extends z.ZodTypeAny>(final: FinalSpec<S>, args: unknown): { ok: true; value: z.infer<S> } | { ok: false; error: string } {
  const first = final.schema.safeParse(args);
  if (first.success) return { ok: true, value: first.data };
  const second = final.schema.safeParse(coerceArgs(args));
  if (second.success) return { ok: true, value: second.data };
  return { ok: false, error: first.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
}

async function runTool(o: { agent: AgentName; emit: Emit; tools: AgentTool[] }, name: string, args: unknown, callId: string) {
  const t = o.tools.find((x) => x.name === name);
  o.emit({ type: "tool_called", data: { agent: o.agent, tool: name, args, callId } });
  let result: unknown;
  if (!t) result = { error: `Unknown tool ${name}` };
  else {
    const parsed = t.schema.safeParse(coerceArgs(args));
    result = parsed.success ? await t.run(parsed.data as never) : { error: parsed.error.issues.map((i) => i.message).join("; ") };
  }
  o.emit({ type: "tool_result", data: { agent: o.agent, tool: name, result: truncate(result), callId } });
  return result;
}

function isToolChoiceError(err: unknown) {
  return String((err as Error)?.message ?? err).toLowerCase().includes("tool_choice");
}

function isToolSupportError(err: unknown) {
  const msg = String((err as Error)?.message ?? err).toLowerCase();
  return msg.includes("tool") || msg.includes("function") || msg.includes("400");
}

/**
 * Runs one agent: a short tool-calling loop where the agent's final answer is itself a tool
 * (validated by zod). Non-final tools are executed and their results fed back.
 */
export async function runAgent<S extends z.ZodTypeAny>(o: RunAgentOptions<S>): Promise<z.infer<S>> {
  const tools = o.tools ?? [];
  if (isMock()) {
    for (const c of o.mockToolCalls ?? []) await runTool({ agent: o.agent, emit: o.emit, tools }, c.name, c.args, `mock_${++callCounter}`);
    return o.final.schema.parse(o.mock());
  }
  const caps = capsFor();
  if (caps.toolMode === "native") {
    let failure: unknown;
    try {
      return await runNative(o, tools);
    } catch (err) {
      if (!isToolSupportError(err)) throw err;
      failure = err;
    }
    if (caps.toolChoiceMode === "forced" && isToolChoiceError(failure)) {
      caps.toolChoiceMode = "auto";
      console.warn(`[llm] model rejected forced tool_choice (${String((failure as Error).message).slice(0, 160)}); retrying with tool_choice=auto`);
      try {
        return await runNative(o, tools);
      } catch (err) {
        if (!isToolSupportError(err)) throw err;
        failure = err;
      }
    }
    caps.toolMode = "json";
    console.warn(`[llm] native tool calling failed (${(failure as Error).message}); switching to JSON tool mode`);
  }
  return runJson(o, tools);
}

/**
 * Tool-call arguments are JSON, and a tight maxTokens truncates them mid-string (e.g. the debrief report card), so the
 * call never validates and every retry fails the same way. Treat maxTokens as a soft hint and always leave headroom.
 */
const NATIVE_MIN_TOKENS = 1200;

async function runNative<S extends z.ZodTypeAny>(o: RunAgentOptions<S>, tools: AgentTool[]): Promise<z.infer<S>> {
  const llm = model({ temperature: o.temperature, maxTokens: Math.max(o.maxTokens ?? 0, NATIVE_MIN_TOKENS) });
  let lastIssue = "";
  const asLc = (t: { name: string; description: string; schema: z.ZodTypeAny }) =>
    tool(async () => "", { name: t.name, description: t.description, schema: t.schema as z.ZodObject<z.ZodRawShape> });
  const finalTool = asLc(o.final);
  const allTools = [...tools.map(asLc), finalTool];
  const messages: BaseMessage[] = [new SystemMessage(o.system), new HumanMessage(o.prompt)];
  const maxRounds = o.maxToolRounds ?? (tools.length ? 2 : 0);

  for (let round = 0; round <= maxRounds + 1; round++) {
    const forceFinal = round >= maxRounds || tools.length === 0;
    const choice =
      capsFor().toolChoiceMode === "auto" ? "auto" : forceFinal ? ({ type: "function", function: { name: o.final.name } } as const) : "required";
    const bound = llm.bindTools(forceFinal ? [finalTool] : allTools, { tool_choice: choice });
    const ai = (await bound.invoke(messages)) as AIMessage;
    const calls = ai.tool_calls ?? [];
    if (!calls.length) {
      try {
        const parsed = parseFinal(o.final, extractJson(textOf(ai)));
        if (parsed.ok) return parsed.value;
      } catch {
        /* fall through */
      }
      messages.push(ai, new HumanMessage(`Respond by calling the ${o.final.name} tool.`));
      continue;
    }
    const finalCall = calls.find((c) => c.name === o.final.name);
    if (finalCall) {
      const parsed = parseFinal(o.final, finalCall.args);
      if (parsed.ok) return parsed.value;
      lastIssue = `invalid args (finish_reason=${String(ai.response_metadata?.finish_reason)}): ${parsed.error}`;
      messages.push(ai);
      for (const c of calls) {
        messages.push(new ToolMessage({ tool_call_id: c.id ?? `c${++callCounter}`, content: c === finalCall ? `Invalid arguments: ${parsed.error}. Call ${o.final.name} again with valid arguments.` : "skipped" }));
      }
      continue;
    }
    messages.push(ai);
    for (const c of calls) {
      const id = c.id ?? `call_${++callCounter}`;
      const result = await runTool({ agent: o.agent, emit: o.emit, tools }, c.name, c.args, id);
      messages.push(new ToolMessage({ tool_call_id: id, content: JSON.stringify(truncate(result)) }));
    }
  }
  console.error(`[llm] ${o.agent} native tool call gave up: ${lastIssue || "model never called the final tool"}`);
  throw new Error(`${o.agent}: no valid ${o.final.name} call`);
}

/**
 * JSON mode wraps the answer in {"tool": ..., "args": {...}} and some models (e.g. claude-haiku) are wordier than the
 * prompt asks, so a tight maxTokens cuts the JSON off mid-string and every retry fails the same way. Give it headroom.
 */
const JSON_MODE_MIN_TOKENS = 1200;

async function runJson<S extends z.ZodTypeAny>(o: RunAgentOptions<S>, tools: AgentTool[]): Promise<z.infer<S>> {
  const llm = model({ temperature: o.temperature, maxTokens: Math.max(o.maxTokens ?? 0, JSON_MODE_MIN_TOKENS) });
  let lastIssue = "";
  const describe = (t: { name: string; description: string; schema: z.ZodTypeAny }) =>
    `- ${t.name}: ${t.description}\n  args (JSON Schema): ${JSON.stringify(z.toJSONSchema(t.schema))}`;
  const system = `${o.system}

You act by calling exactly one tool per message. Available tools:
${[...tools, o.final].map(describe).join("\n")}

Respond with ONLY a JSON object, no prose and no code fences: {"tool": "<tool name>", "args": { ... }}.
You must finish by calling "${o.final.name}".`;
  const messages: BaseMessage[] = [new SystemMessage(system), new HumanMessage(o.prompt)];
  const maxRounds = o.maxToolRounds ?? (tools.length ? 2 : 0);

  for (let round = 0; round <= maxRounds + 1; round++) {
    const ai = await llm.invoke(messages);
    let req: { tool?: string; args?: unknown };
    try {
      req = extractJson(textOf(ai)) as typeof req;
    } catch {
      lastIssue = `unparseable output (finish_reason=${String(ai.response_metadata?.finish_reason)}): ${textOf(ai).slice(0, 200)}`;
      messages.push(ai, new HumanMessage(`Reply with only the JSON object calling ${o.final.name}.`));
      continue;
    }
    const name = req.tool ?? o.final.name;
    const args = req.tool ? req.args : req;
    if (name === o.final.name || round > maxRounds) {
      const parsed = parseFinal(o.final, args);
      if (parsed.ok) return parsed.value;
      lastIssue = `invalid args: ${parsed.error}`;
      messages.push(ai, new HumanMessage(`Invalid arguments: ${parsed.error}. Call ${o.final.name} again.`));
      continue;
    }
    const result = await runTool({ agent: o.agent, emit: o.emit, tools }, name, args, `json_${++callCounter}`);
    messages.push(ai, new HumanMessage(`Result of ${name}: ${JSON.stringify(truncate(result))}\nNow continue (call another tool or ${o.final.name}).`));
  }
  console.error(`[llm] ${o.agent} JSON mode gave up: ${lastIssue}`);
  throw new Error(`${o.agent}: no valid ${o.final.name} JSON`);
}

/** Cheap reachability probe for /api/health. */
export async function pingModel(): Promise<{ ok: boolean; model?: string; error?: string }> {
  if (isMock()) return { ok: true, model: "mock" };
  if (!llmConfigured()) return { ok: false, error: "LiteLLM is not configured" };
  try {
    const res = await model({ maxTokens: 5, temperature: 0 }).invoke([new HumanMessage("Reply with OK.")]);
    return { ok: Boolean(textOf(res) || res), model: process.env.LITELLM_MODEL };
  } catch (err) {
    return { ok: false, model: process.env.LITELLM_MODEL, error: String((err as Error).message).slice(0, 200) };
  }
}
