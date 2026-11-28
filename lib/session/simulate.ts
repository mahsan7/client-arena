import type { TraineePersona } from "@/lib/agents/trainee";
import type { SessionEvent } from "./events";
import { applyEvent, initialState, reduceEvents, type SessionState } from "./reducer";
import { newSessionId, runDebrief, runStart, runTrainee, runTurn } from "./runner";

/** Plays a whole Watch-mode session server-side (used by the eval script, featured-session export and tests). */
export async function simulateSession(scenarioId: string, persona: TraineePersona, onEvent?: (e: SessionEvent) => void) {
  const events: SessionEvent[] = [];
  let state: SessionState = initialState();
  const sink = (e: SessionEvent) => {
    events.push(e);
    state = applyEvent(state, e);
    onEvent?.(e);
  };
  const sessionId = newSessionId();
  await runStart({ sessionId, scenarioId, mode: persona === "pro" ? "watch-pro" : "watch-rookie" }, sink);
  for (let i = 0; i < 6 && state.status !== "ended"; i++) {
    const { text } = await runTrainee(state, persona, sink);
    await runTurn(state, text, false, sink);
  }
  await runDebrief(state, sink);
  return { sessionId, events, state, replayed: reduceEvents(events) };
}
