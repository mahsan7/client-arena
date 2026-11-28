import { z } from "zod";
import { runAgent } from "@/lib/llm";
import type { Plan } from "@/lib/types";
import { type AgentCtx, formatTranscript, withAgent } from "./common";

export const MAX_TURNS = 6;

const PlanSchema = z.object({
  variationIndex: z.number().describe("Index of the hidden-agenda variation to use this session"),
  twistTurn: z.number().describe("Trainee turn (2-4) on which the twist should fire"),
  focus: z.string().describe("One sentence: the skill this session will test hardest"),
});

export async function planSession(ctx: AgentCtx): Promise<Plan> {
  const { scenario } = ctx;
  return withAgent(
    ctx.emit,
    { agent: "director", node: "plan", label: "Director plans the session" },
    async () => {
      const out = await runAgent({
        agent: "director",
        emit: ctx.emit,
        temperature: 0.9,
        maxTokens: 250,
        system:
          "You are the Director of a client-conversation training simulator. Before each session you pick a hidden-agenda variation and when the twist lands, so no two sessions are identical.",
        prompt: `Scenario: ${scenario.title}. ${scenario.hidden.summary}
Variations:
${scenario.hidden.variations.map((v, i) => `${i}: ${v}`).join("\n")}
Twist (default turn ${scenario.twist.defaultTurn}): ${scenario.twist.text}
Pick a variation and a twist turn between 2 and 4.`,
        final: { name: "set_plan", description: "Lock in the session plan", schema: PlanSchema },
        mock: () => ({ variationIndex: 0, twistTurn: scenario.twist.defaultTurn, focus: "Staying calm while protecting margin." }),
      });
      const idx = Math.max(0, Math.min(scenario.hidden.variations.length - 1, Math.round(out.variationIndex)));
      const plan: Plan = {
        variation: scenario.hidden.variations[idx],
        twistTurn: Math.max(2, Math.min(4, Math.round(out.twistTurn))),
        focus: out.focus,
      };
      return { output: plan, summary: `Twist on turn ${plan.twistTurn}. Focus: ${plan.focus}` };
    },
    () => ({
      output: { variation: scenario.hidden.variations[0], twistTurn: scenario.twist.defaultTurn, focus: "Handling pressure without giving away margin." },
      summary: "Used default plan",
    }),
  );
}

const DecisionSchema = z.object({
  action: z.enum(["continue", "twist", "end"]).describe("continue the conversation, fire the planned twist, or end the session because it is clearly resolved or deadlocked"),
  reason: z.string().describe("One short sentence explaining the decision"),
  nextSpeaker: z.enum(["client", "stakeholder"]).optional().describe("Who should reply next, if a stakeholder is on the call"),
});

export type DirectorDecision = {
  action: "continue" | "twist" | "spawn" | "end";
  reason: string;
  nextSpeaker: "client" | "stakeholder";
};

/** Runs every turn in parallel with the Observer. Code guards keep the LLM's choice within the plan. */
export async function directTurn(ctx: AgentCtx, traineeMessage: string): Promise<DirectorDecision> {
  const { scenario, state } = ctx;
  const turn = state.turn + 1;
  const plan = state.plan ?? { twistTurn: scenario.twist.defaultTurn, variation: "", focus: "" };
  const hasStakeholder = Boolean(state.activeStakeholder);

  return withAgent(
    ctx.emit,
    { agent: "director", node: "director", label: "Director decides the next beat" },
    async () => {
      const out = await runAgent({
        agent: "director",
        emit: ctx.emit,
        maxTokens: 200,
        system:
          "You are the Director of a client-conversation training simulator. Each turn you decide the next beat: continue, fire the planned twist, or end. Fire the twist at a dramatic moment near its planned turn. End only if the issue is clearly resolved with explicit agreement, or hopelessly deadlocked.",
        prompt: `Scenario: ${scenario.title}. Trainee turn ${turn} of ${MAX_TURNS}.
Planned twist turn: ${plan.twistTurn}. Twist already fired: ${state.twistFired}. Twist: ${scenario.twist.text}
Stakeholder on the call: ${hasStakeholder ? `${state.activeStakeholder!.name} (${state.activeStakeholder!.role})` : "none"}.
Client patience before this turn: ${state.patience}/100 (${state.mood}).

Conversation:
${formatTranscript(scenario, state, 8)}
[turn ${turn}] Account manager: ${traineeMessage}`,
        final: { name: "decide", description: "Decide the next beat of the session", schema: DecisionSchema },
        mock: () => ({ action: (!state.twistFired && turn >= plan.twistTurn ? "twist" : "continue") as "twist" | "continue", reason: "Following the plan." }),
      });

      let action: DirectorDecision["action"] = out.action;
      let reason = out.reason;
      if (action === "twist" && (state.twistFired || turn < 2)) {
        action = "continue";
        reason = state.twistFired ? "Twist already used; continuing." : "Too early for the twist; continuing.";
      }
      if (action === "end" && turn < 2) {
        action = "continue";
        reason = "Too early to end; continuing.";
      }
      if (!state.twistFired && turn >= plan.twistTurn + 1 && action !== "end") {
        action = "twist";
        reason = "Planned twist is overdue; firing it now.";
      }
      if (action === "twist" && scenario.twist.kind === "stakeholder") action = "spawn";

      const stakeholderAvailable = hasStakeholder || action === "spawn";
      const nextSpeaker: DirectorDecision["nextSpeaker"] =
        action === "spawn" ? "stakeholder" : stakeholderAvailable && out.nextSpeaker === "stakeholder" ? "stakeholder" : "client";

      return { output: { action, reason, nextSpeaker }, summary: `${action}: ${reason}` };
    },
    () => ({ output: { action: "continue", reason: "Director unavailable; continuing.", nextSpeaker: hasStakeholder ? "stakeholder" : "client" }, summary: "Defaulted to continue" }),
  );
}
