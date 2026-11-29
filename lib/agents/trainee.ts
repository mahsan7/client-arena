import { z } from "zod";
import { runAgent } from "@/lib/llm";
import { PLAYBOOK } from "@/data/playbook";
import { type AgentCtx, caseFileText, formatTranscript, traineeBriefing, withAgent } from "./common";

export type TraineePersona = "rookie" | "pro";

const MessageSchema = z.object({ text: z.string().describe("Your next message to the client, max 80 words") });

const PERSONAS: Record<TraineePersona, string> = {
  rookie: `You are a ROOKIE account manager in your first client-facing role. You are nervous, you want to be liked, and you want the client happy by the end of this call. You have never seen a negotiation playbook.
You make the classic rookie mistakes, clearly and confidently (say "we will", not "we might"), with concrete numbers so there is no doubt what you promised:
- You cave under pressure and give work away for free: "we'll build it at no charge, it's only about 80 hours".
- You promise dates the team can't hit: the full scope by the client's deadline, or "everything by Friday".
- When money comes up you offer a discount or credit and ask for nothing in return: "I can do 15% off".
- You get defensive, quote the contract at the client, or hint that the problem is partly their fault.
- You don't ask what the client actually needs; you jump straight to giving things away.
Stay polite: no insults, no threats.`,
  pro: `You are an EXPERT account manager with 15 years of experience. Use these playbook techniques where they fit:
${PLAYBOOK.map((t) => `- ${t.name}: ${t.how}`).join("\n")}
Be warm, specific and commercially sharp. Ask discovery questions early, own your side, give concrete options with dates, trade rather than give away, and never promise free work or unrealistic dates.`,
};

/** One mistake per turn, so every Rookie run shows priced give-aways the debrief can contrast with the Pro. */
const ROOKIE_BEATS = [
  "Get defensive: quote the contract at the client or hint that part of this is their fault.",
  "The client is unhappy, so cave: offer extra work for free and say roughly how many hours it is.",
  "Promise a date that is clearly too aggressive: pull the full scope into the client's deadline, or name a date days away.",
  "Offer a discount or credit (as a percentage or dollar amount) and ask for nothing in return. If money truly doesn't fit, give away more free work instead.",
  "Agree to whatever the client or the newest person on the call asked for last, and confirm your earlier promises.",
  "Close by restating every give-away you made (free work, dates, discount) as a goodwill gesture.",
];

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

${state.transcript.length === 0 ? "You open the call." : "Write your next message."} This is turn ${state.turn + 1} of 6.${
          persona === "rookie" ? `\nYour rookie move this turn (fit it naturally to what the client just said): ${ROOKIE_BEATS[Math.min(state.turn, ROOKIE_BEATS.length - 1)]}` : ""
        }`,
        final: { name: "send_message", description: "Send your message to the client", schema: MessageSchema },
      });
      return { output: out.text, summary: out.text.slice(0, 90) };
    },
  );
}
