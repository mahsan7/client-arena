import { z } from "zod";
import { runAgent } from "@/lib/llm";
import { PLAYBOOK } from "@/data/playbook";
import { type AgentCtx, caseFileText, formatTranscript, traineeBriefing, withAgent } from "./common";

export type TraineePersona = "rookie" | "pro";

const MessageSchema = z.object({ text: z.string().describe("Your next message to the client, max 80 words") });

const PERSONAS: Record<TraineePersona, string> = {
  rookie: `You are a ROOKIE account manager in their first client-facing role. You are nervous and want to be liked. Make realistic rookie mistakes: get defensive, quote the contract at the client, say vague things like "we'll try" or "let me check with the team", over-promise free work or impossible dates to make the client happy, and occasionally imply the client is at fault. Stay professional: no insults, no threats.`,
  pro: `You are an EXPERT account manager with 15 years of experience. Use these playbook techniques where they fit:
${PLAYBOOK.map((t) => `- ${t.name}: ${t.how}`).join("\n")}
Be warm, specific and commercially sharp. Ask discovery questions early, own your side, give concrete options with dates, trade rather than give away, and never promise free work or unrealistic dates.`,
};

export async function traineeMessage(ctx: AgentCtx, persona: TraineePersona): Promise<string> {
  const { scenario, state } = ctx;
  return withAgent(
    ctx.emit,
    { agent: "trainee", node: "trainee", label: `Trainee Bot (${persona === "pro" ? "Pro" : "Rookie"}) writes a reply` },
    async () => {
      const out = await runAgent({
        agent: "trainee",
        emit: ctx.emit,
        temperature: persona === "rookie" ? 0.9 : 0.5,
        maxTokens: 300,
        system: `${PERSONAS[persona]}\n\nWrite only your spoken message: natural, max 80 words, no stage directions.`,
        prompt: `${traineeBriefing(scenario)}

Case file:
${caseFileText(scenario, state)}

Conversation so far:
${formatTranscript(scenario, state, 10)}

${state.transcript.length === 0 ? "You open the call." : "Write your next message."} This is turn ${state.turn + 1} of 6.`,
        final: { name: "send_message", description: "Send your message to the client", schema: MessageSchema },
        mock: () => ({
          text:
            persona === "pro"
              ? `I hear you, and I want to get this right for you. Can I ask what's driving the timing? Then I'll lay out two concrete options with dates and costs, turn ${state.turn + 1}.`
              : `Well, technically the contract says that's out of scope, but we'll try to squeeze it in for free, turn ${state.turn + 1}.`,
        }),
      });
      return { output: out.text, summary: out.text.slice(0, 90) };
    },
  );
}
