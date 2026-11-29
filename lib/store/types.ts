import type { SessionEvent } from "@/lib/session/events";
import type { Mode, Outcome } from "@/lib/types";

/** `model` is the LLM that ran the session ("mock" when mock responses were on). Absent on sessions saved before this was tracked. */
export type NewSession = { id: string; scenarioId: string; mode: Mode; visitorId?: string; model?: string };

export type SessionStatus = "live" | "completed" | "abandoned";

export type SessionSummary = {
  id: string;
  scenarioId: string;
  mode: Mode;
  status: SessionStatus;
  visitorId?: string;
  model?: string;
  turns: number;
  outcome?: Outcome;
  retainedUsd?: number;
  leakedUsd?: number;
  overallScore?: number;
  createdAt: string;
  updatedAt: string;
  durationMs: number;
  featured?: boolean;
};

export type CompletionSummary = { turns: number; outcome: Outcome; retainedUsd: number; leakedUsd: number; overallScore: number };

export type ListFilter = {
  scenarioId?: string;
  mode?: string;
  outcome?: string;
  visitorId?: string;
  cursor?: string;
  limit: number;
};

export interface SessionStore {
  readonly kind: "postgres" | "file";
  create(meta: NewSession): Promise<void>;
  appendEvents(sessionId: string, events: SessionEvent[]): Promise<void>;
  complete(sessionId: string, summary: CompletionSummary): Promise<void>;
  list(filter: ListFilter): Promise<{ items: SessionSummary[]; next?: string }>;
  get(sessionId: string): Promise<{ meta: SessionSummary; events: SessionEvent[] } | null>;
  hide(sessionId: string): Promise<void>;
  /** Permanently removes the session and its events. No-op if it doesn't exist. */
  delete(sessionId: string): Promise<void>;
}

export const ABANDONED_AFTER_MS = 30 * 60 * 1000;

export function effectiveStatus(status: string, updatedAt: string): SessionStatus {
  if (status === "completed") return "completed";
  return Date.now() - new Date(updatedAt).getTime() > ABANDONED_AFTER_MS ? "abandoned" : "live";
}
