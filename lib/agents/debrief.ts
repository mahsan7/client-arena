import { z } from "zod";
import { runAgent } from "@/lib/llm";
import { SCENARIOS, allGoals } from "@/data/scenarios";
import type { OutcomeResult } from "@/lib/engine/outcome";
import { RUBRIC_LABELS, RUBRIC_SKILLS } from "@/lib/types";
import { usd } from "@/lib/utils";
import { type AgentCtx, speakerLabel, withAgent } from "./common";

function fullTranscript(ctx: AgentCtx) {
  const { scenario, state } = ctx;
  return state.transcript.map((l) => `[turn ${l.turn}] ${speakerLabel(scenario, l)}: ${l.text}`).join("\n");
}

function rubricText(ctx: AgentCtx) {
  return ctx.state.rubric
    .map((r) => `turn ${r.turn}: ${RUBRIC_SKILLS.map((k) => `${RUBRIC_LABELS[k]} ${r.scores[k]}`).join(", ")}. ${r.evidence}`)
    .join("\n");
}

const MomentsSchema = z.object({
  keyMoments: z
    .array(z.object({ turn: z.number(), title: z.string().describe("3-6 words"), detail: z.string().describe("One sentence"), impact: z.enum(["positive", "negative"]) }))
    .describe("3 to 5 moments that changed the outcome"),
  bestTurn: z.number().describe("Turn number of the trainee's best reply"),
  bestWhy: z.string().describe("One sentence"),
  worstTurn: z.number().describe("Turn number of the trainee's weakest reply"),
  worstWhy: z.string().describe("One sentence"),
});
export type Moments = z.infer<typeof MomentsSchema>;

export async function analyzeMoments(ctx: AgentCtx): Promise<Moments> {
  const turns = ctx.state.rubric;
  const byAvg = [...turns].sort((a, b) => avg(b.scores) - avg(a.scores));
  const fallback: Moments = {
    keyMoments: turns.slice(0, 3).map((r) => ({ turn: r.turn, title: `Turn ${r.turn}`, detail: r.evidence, impact: avg(r.scores) >= 2 ? "positive" : "negative" })),
    bestTurn: byAvg[0]?.turn ?? 1,
    bestWhy: byAvg[0]?.evidence ?? "",
    worstTurn: byAvg[byAvg.length - 1]?.turn ?? 1,
    worstWhy: byAvg[byAvg.length - 1]?.evidence ?? "",
  };
  return withAgent(
    ctx.emit,
    { agent: "debrief", node: "momentsAnalyst", label: "Debrief Analyst finds key moments" },
    async () => {
      const out = await runAgent({
        agent: "debrief",
        emit: ctx.emit,
        temperature: 0.2,
        maxTokens: 600,
        system: "You are the Debrief Analyst for a client-conversation training simulator. Identify the moments that decided the outcome, and the trainee's best and weakest replies.",
        prompt: `Scenario: ${ctx.scenario.title}. Hidden agenda: ${ctx.scenario.hidden.summary}

Transcript:
${fullTranscript(ctx)}

Observer scores per trainee turn:
${rubricText(ctx)}
Triggers hit: ${ctx.state.triggersHit.join(", ") || "none"}`,
        final: { name: "submit_moments", description: "Submit key moments", schema: MomentsSchema },
        mock: () => fallback,
      });
      return { output: out, summary: `${out.keyMoments.length} key moments; best turn ${out.bestTurn}, weakest turn ${out.worstTurn}` };
    },
    () => ({ output: fallback, summary: "Used score-based moments" }),
  );
}

const RewriteSchema = z.object({
  bestRewrite: z.string().describe("How a pro would say the best reply, max 80 words"),
  worstRewrite: z.string().describe("How a pro would say the weakest reply, max 80 words"),
});

export async function writeRewrites(ctx: AgentCtx, m: Moments) {
  const text = (turn: number) => ctx.state.transcript.find((l) => l.speaker === "trainee" && l.turn === turn)?.text ?? "";
  const best = text(m.bestTurn);
  const worst = text(m.worstTurn);
  return withAgent(
    ctx.emit,
    { agent: "debrief", node: "rewriteAgent", label: "Rewrite agent: how a pro would say it" },
    async () => {
      const out = await runAgent({
        agent: "debrief",
        emit: ctx.emit,
        temperature: 0.4,
        maxTokens: 500,
        system: "You are an expert account manager rewriting a trainee's replies the way a pro would say them: warm, specific, owning their side, offering options, protecting margin. Keep each rewrite natural and under 80 words.",
        prompt: `Scenario: ${ctx.scenario.title}. ${ctx.scenario.briefing.situation}

Transcript:
${fullTranscript(ctx)}

Best reply (turn ${m.bestTurn}): """${best}"""
Weakest reply (turn ${m.worstTurn}): """${worst}"""`,
        final: { name: "submit_rewrites", description: "Submit pro rewrites", schema: RewriteSchema },
        mock: () => ({ bestRewrite: `${best} And I'll confirm it in writing today.`, worstRewrite: "I hear you. Let me own our part, give you two options with dates and costs, and confirm in writing today." }),
      });
      return { output: { ...out, best, worst }, summary: "Pro rewrites ready" };
    },
    () => ({ output: { bestRewrite: "", worstRewrite: "", best, worst }, summary: "Skipped rewrites" }),
  );
}

const ReportSchema = z.object({
  headline: z.string().describe("One punchy line summarizing the session, max 12 words"),
  summary: z.string().describe("2-3 sentences for the trainee's manager"),
  strengths: z.array(z.string()).describe("2-3 short bullet points"),
  improvements: z.array(z.string()).describe("2-3 short, specific bullet points"),
  nextScenarioId: z.string().describe("ID of the scenario to practise next"),
  nextScenarioReason: z.string().describe("One sentence"),
  managerNote: z.string().describe("One sentence coaching note for the manager"),
});

export async function writeReport(ctx: AgentCtx, outcome: OutcomeResult, m: Moments) {
  const others = SCENARIOS.filter((s) => s.id !== ctx.scenario.id);
  return withAgent(
    ctx.emit,
    { agent: "debrief", node: "reportWriter", label: "Report writer drafts the report card" },
    async () => {
      const out = await runAgent({
        agent: "debrief",
        emit: ctx.emit,
        temperature: 0.3,
        maxTokens: 600,
        system: "You write concise, manager-ready training report cards for client-conversation practice. Be specific and honest; refer to what the trainee actually said.",
        prompt: `Scenario: ${ctx.scenario.title}. Outcome: ${outcome.outcome} (${outcome.reason}). Account retained: ${usd(outcome.retainedUsd)}. Margin leaked: ${usd(outcome.leakedUsd)}. Overall score ${outcome.overallScore}/100.
Skill averages (0-4): ${RUBRIC_SKILLS.map((k) => `${RUBRIC_LABELS[k]} ${outcome.skillAverages[k]}`).join(", ")}.
Key moments: ${m.keyMoments.map((k) => `turn ${k.turn} ${k.title} (${k.impact}): ${k.detail}`).join(" | ")}
Commitments made: ${ctx.state.commitments.map((c) => `${c.text} (${usd(c.costUsd)})`).join("; ") || "none"}

Transcript:
${fullTranscript(ctx)}

Pick the next scenario from: ${others.map((s) => `${s.id} (${s.category})`).join(", ")}.`,
        final: { name: "submit_report", description: "Submit the report card", schema: ReportSchema },
        mock: () => ({
          headline: outcome.outcome === "saved" ? "Account saved with margin intact" : "Room to grow under pressure",
          summary: `The trainee finished with the account ${outcome.outcome.replace("_", " ")} and ${usd(outcome.leakedUsd)} in leaked margin.`,
          strengths: ["Stayed professional"],
          improvements: ["Offer concrete options with dates"],
          nextScenarioId: others[0].id,
          nextScenarioReason: "Practise a different kind of pressure.",
          managerNote: "Review the weakest turn together.",
        }),
      });
      const next = others.find((s) => s.id === out.nextScenarioId) ?? others[0];
      return { output: { ...out, nextScenarioId: next.id }, summary: out.headline };
    },
    () => ({
      output: {
        headline: "Session complete",
        summary: outcome.reason,
        strengths: [],
        improvements: [],
        nextScenarioId: others[0].id,
        nextScenarioReason: "Try a different kind of pressure.",
        managerNote: "Replay the session together.",
      },
      summary: "Used a basic report",
    }),
  );
}

export function goalReveal(ctx: AgentCtx) {
  return allGoals(ctx.scenario).map((g) => ({ label: g.label, met: Boolean(ctx.state.goals[g.id]) }));
}

function avg(scores: Record<string, number>) {
  const v = Object.values(scores);
  return v.reduce((a, b) => a + b, 0) / (v.length || 1);
}
