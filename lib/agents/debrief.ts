import { z } from "zod";
import { runAgent } from "@/lib/llm";
import { SCENARIOS, allGoals } from "@/data/scenarios";
import { searchPlaybook } from "@/data/playbook";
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
  rewrite: z.string().describe("The pro's version of this reply, spoken aloud, max 80 words"),
});

// Scenario-neutral last resort, only used if the model keeps echoing the trainee's own words.
const GENERIC_WORST_REWRITE =
  "I hear you, and I'm sorry for the impact this has had. Let me own our side of it first, then walk you through what we know. I'll give you a clear plan with dates today and confirm it in writing.";

function words(s: string) {
  return new Set(s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean));
}

/** Word-overlap similarity (0-1). Used to detect "rewrites" that are just the original with typos fixed. */
function similarity(a: string, b: string) {
  const A = words(a);
  const B = words(b);
  if (!A.size || !B.size) return 0;
  let shared = 0;
  A.forEach((w) => B.has(w) && shared++);
  return shared / Math.max(A.size, B.size);
}

const REWRITE_SYSTEM =
  "You are an expert account manager coaching a trainee. Write what a seasoned pro would say in that exact moment of the call: warm, specific, using the real facts of the case, acknowledging the client's pain, owning your side without being defensive, offering concrete options or next steps with dates, protecting margin. " +
  "Speak as the trainee would, in first person, to the client. NEVER copy, lightly edit or fix typos in the trainee's wording: change the substance and approach, not just the polish. Natural spoken language, under 80 words.";

export async function writeRewrites(ctx: AgentCtx, m: Moments) {
  const text = (turn: number) => ctx.state.transcript.find((l) => l.speaker === "trainee" && l.turn === turn)?.text ?? "";
  const best = text(m.bestTurn);
  const worst = text(m.worstTurn);
  const { scenario } = ctx;

  // Same grounding for both rewrites: the timeline facts and the playbook techniques that apply to the moment.
  const facts = scenario.caseFile.projectLog.map((l) => `- ${l.date}: ${l.entry}`).join("\n");
  const techniquesFor = (query: string) =>
    searchPlaybook(`${scenario.category} ${query}`, 3)
      .map((t) => `- ${t.name}: ${t.how} Example: "${t.example}"`)
      .join("\n");

  // One focused call per reply, so the weak reply gets the same effort as the strong one.
  const rewriteOne = async (kind: "best" | "worst", reply: string, why: string): Promise<string> => {
    if (!reply) return "";
    const brief =
      kind === "best"
        ? "This was the trainee's STRONGEST reply. Keep what worked and make it even sharper: tighter, more specific, with a concrete commitment."
        : "This was the trainee's WEAKEST reply. Fix exactly what went wrong (see the reason below) and show the trainee what to say instead.";
    const attempt = (extra: string) =>
      runAgent({
        agent: "debrief",
        emit: ctx.emit,
        temperature: 0.5,
        maxTokens: 400,
        system: REWRITE_SYSTEM,
        prompt: `Scenario: ${scenario.title}. ${scenario.briefing.situation}

Case facts you may use:
${facts}

Playbook techniques that apply:
${techniquesFor(`${why} ${reply}`)}

Transcript:
${fullTranscript(ctx)}

${brief}
Reply to rewrite: """${reply}"""
Observer's note: ${why}${extra}`,
        final: { name: "submit_rewrite", description: "Submit the pro rewrite", schema: RewriteSchema },
        mock: () => ({ rewrite: kind === "best" ? `${reply} And I'll confirm it in writing today.` : GENERIC_WORST_REWRITE }),
      });

    let out = (await attempt("")).rewrite;
    if (kind === "worst" && (!out.trim() || similarity(out, reply) > 0.7)) {
      out = (await attempt("\n\nYour previous attempt was nearly identical to the trainee's words. Write a genuinely different reply that fixes the problem in the observer's note.")).rewrite;
      if (!out.trim() || similarity(out, reply) > 0.7) out = GENERIC_WORST_REWRITE;
    }
    return out;
  };

  return withAgent(
    ctx.emit,
    { agent: "debrief", node: "rewriteAgent", label: "Rewrite agent: how a pro would say it" },
    async () => {
      const [bestRewrite, worstRewrite] = await Promise.all([rewriteOne("best", best, m.bestWhy), rewriteOne("worst", worst, m.worstWhy)]);
      return { output: { bestRewrite, worstRewrite, best, worst }, summary: "Pro rewrites ready" };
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
