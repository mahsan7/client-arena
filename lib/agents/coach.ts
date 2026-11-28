import { z } from "zod";
import { runAgent, type AgentTool } from "@/lib/llm";
import { PLAYBOOK, searchPlaybook } from "@/data/playbook";
import { type AgentCtx, caseFileText, formatTranscript, traineeBriefing, withAgent } from "./common";

const TipSchema = z.object({
  technique: z.string().describe("Name of the playbook technique to use next"),
  tip: z.string().describe("Second-person, actionable whisper for the next reply, max 35 words"),
  why: z.string().describe("Why this works right now, max 20 words"),
});
export type CoachTip = z.infer<typeof TipSchema>;

const DraftSchema = z.object({ text: z.string().describe("The full reply the trainee could send, max 90 words") });

const searchSchema = z.object({ query: z.string().describe("Describe the situation, e.g. 'angry client demands free feature'") });

function coachTools(): AgentTool[] {
  return [
    {
      name: "search_playbook",
      description: "Search the negotiation playbook for techniques that fit the current situation.",
      schema: searchSchema,
      run: (args: z.infer<typeof searchSchema>) => searchPlaybook(args.query).map((t) => ({ name: t.name, when: t.when, how: t.how, example: t.example })),
    },
  ] as AgentTool[];
}

function coachContext(ctx: AgentCtx) {
  const { scenario, state } = ctx;
  const last = state.rubric[state.rubric.length - 1];
  return `${traineeBriefing(scenario)}

Case file:
${caseFileText(scenario, state)}

Conversation so far:
${formatTranscript(scenario, state, 8)}

Client's visible mood: ${state.mood}.${last ? `\nObserver feedback on the trainee's last reply: ${last.evidence}` : ""}`;
}

const COACH_SYSTEM = `You are the Coach in a client-conversation training simulator. You whisper to the trainee (an account manager at Kestrel Digital) before each reply. You do not know the client's hidden agenda; you read the situation like an experienced mentor. Ground advice in the playbook: search it first, then give one specific, actionable tip.`;

export async function coachTip(ctx: AgentCtx): Promise<CoachTip | null> {
  return withAgent<CoachTip | null>(
    ctx.emit,
    { agent: "coach", node: "coach", label: "Coach prepares a tip" },
    async () => {
      const tip = await runAgent({
        agent: "coach",
        emit: ctx.emit,
        temperature: 0.4,
        maxTokens: 300,
        maxToolRounds: 1,
        system: COACH_SYSTEM,
        prompt: `${coachContext(ctx)}\n\nWhat should the trainee do in their next reply?`,
        tools: coachTools(),
        final: { name: "give_tip", description: "Whisper one tip to the trainee", schema: TipSchema },
        mockToolCalls: [{ name: "search_playbook", args: { query: `${ctx.state.mood} client ${ctx.scenario.category}` } }],
        mock: () => {
          const t = searchPlaybook(`${ctx.scenario.category} ${ctx.state.mood}`)[0] ?? PLAYBOOK[0];
          return { technique: t.name, tip: t.how, why: t.when };
        },
      });
      return { output: tip, summary: `${tip.technique}: ${tip.tip}` };
    },
    () => ({ output: null, summary: "Skipped (coach unavailable)" }),
  );
}

export async function coachDraft(ctx: AgentCtx): Promise<string | null> {
  return withAgent<string | null>(
    ctx.emit,
    { agent: "coach", node: "coach", label: "Coach drafts a reply" },
    async () => {
      const out = await runAgent({
        agent: "coach",
        emit: ctx.emit,
        temperature: 0.5,
        maxTokens: 350,
        maxToolRounds: 1,
        system: `${COACH_SYSTEM}\nNow write the trainee's next reply for them: natural, spoken, specific, max 90 words. Use real facts from the case file. Never promise free work or unrealistic dates.`,
        prompt: `${coachContext(ctx)}${ctx.state.coachTip ? `\n\nYour last tip: ${ctx.state.coachTip.technique}: ${ctx.state.coachTip.tip}` : ""}\n\nDraft the trainee's next reply.`,
        tools: coachTools(),
        final: { name: "draft_reply", description: "Write the reply the trainee could send", schema: DraftSchema },
        mock: () => ({ text: "I understand the pressure this puts on you. Here are two options with clear trade-offs, and I'll confirm dates in writing today." }),
      });
      return { output: out.text, summary: out.text.slice(0, 80) };
    },
    () => ({ output: null, summary: "Skipped (coach unavailable)" }),
  );
}
