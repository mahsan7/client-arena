import { Annotation } from "@langchain/langgraph";
import type { CoachTip } from "@/lib/agents/coach";
import type { Reply } from "@/lib/agents/client";
import type { DirectorDecision } from "@/lib/agents/director";
import type { Moments } from "@/lib/agents/debrief";
import type { Observation } from "@/lib/agents/observer";
import type { OutcomeResult } from "@/lib/engine/outcome";
import type { SessionState } from "@/lib/session/reducer";
import type { Debrief, EndReason, Mood, Plan } from "@/lib/types";

/** Node names must differ from these keys (LangGraph rule), hence `patienceEngine` vs `turnResult`. */
export const TurnAnnotation = Annotation.Root({
  session: Annotation<SessionState>,
  traineeMessage: Annotation<string>,
  observation: Annotation<Observation | undefined>,
  decision: Annotation<DirectorDecision | undefined>,
  turnResult: Annotation<{ patience: number; delta: number; mood: Mood; endReason?: EndReason } | undefined>,
  working: Annotation<SessionState | undefined>,
  draft: Annotation<{ speaker: "client" | "stakeholder"; reply: Reply } | undefined>,
  rewrites: Annotation<number>,
  feedback: Annotation<string | undefined>,
  approved: Annotation<{ speaker: "client" | "stakeholder"; name: string; text: string; mood: Mood } | undefined>,
  tip: Annotation<CoachTip | null | undefined>,
});
export type TurnGraphState = typeof TurnAnnotation.State;

export const StartAnnotation = Annotation.Root({
  session: Annotation<SessionState>,
  planOut: Annotation<Plan | undefined>,
  openerText: Annotation<string | undefined>,
  tip: Annotation<CoachTip | null | undefined>,
});
export type StartGraphState = typeof StartAnnotation.State;

export const DebriefAnnotation = Annotation.Root({
  session: Annotation<SessionState>,
  outcomeOut: Annotation<OutcomeResult | undefined>,
  momentsOut: Annotation<Moments | undefined>,
  rewritesOut: Annotation<{ bestRewrite: string; worstRewrite: string; best: string; worst: string } | undefined>,
  reportOut: Annotation<
    | {
        headline: string;
        summary: string;
        strengths: string[];
        improvements: string[];
        nextScenarioId: string;
        nextScenarioReason: string;
        managerNote: string;
      }
    | undefined
  >,
  debriefOut: Annotation<Debrief | undefined>,
});
export type DebriefGraphState = typeof DebriefAnnotation.State;
