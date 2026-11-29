export type Mode = "play" | "watch-rookie" | "watch-pro";
export type Speaker = "trainee" | "client" | "stakeholder" | "system";
export type Mood = "cooperative" | "guarded" | "angry" | "ready to walk";
export type Outcome = "saved" | "at_risk" | "lost";
export type EndReason = "resolved" | "patience_zero" | "red_line" | "turn_cap";

export const RUBRIC_SKILLS = ["empathy", "clarity", "ownership", "solution", "commercial"] as const;
export type RubricSkill = (typeof RUBRIC_SKILLS)[number];
export const RUBRIC_LABELS: Record<RubricSkill, string> = {
  empathy: "Empathy",
  clarity: "Clarity",
  ownership: "Ownership",
  solution: "Solution orientation",
  commercial: "Commercial awareness",
};

export type Persona = {
  name: string;
  role: string;
  initials: string;
  color: string;
  /** How they talk and behave. */
  persona: string;
  /** What this person cares about most. */
  priorities: string;
};

export type Clause = { id: string; title: string; text: string };
export type LogEntry = { id: string; date: string; entry: string };
export type CapacityRow = { team: string; hoursPerWeek: number; note: string };
export type RateRow = { role: string; rateUsd: number };

export type Goal = { id: string; label: string; description: string };
export type Trigger = { id: string; label: string; description: string; delta: number };
export type RedLine = { id: string; description: string };

export type Scenario = {
  id: string;
  version: number;
  title: string;
  category: string;
  tagline: string;
  difficulty: 1 | 2 | 3;
  company: string;
  accountValue: number;
  initialPatience: number;
  firstSpeaker: "client" | "trainee";
  client: Persona;
  briefing: {
    yourRole: string;
    situation: string;
    yourGoal: string;
    atStake: string;
  };
  caseFile: {
    clauses: Clause[];
    projectLog: LogEntry[];
    capacity: CapacityRow[];
    rateCard: RateRow[];
    blendedRateUsd: number;
  };
  /** The client's own view of events, used in the client prompt. */
  clientPerspective: string;
  hidden: {
    summary: string;
    primaryGoals: Goal[];
    secondaryGoals: Goal[];
    triggers: Trigger[];
    redLines: RedLine[];
    neverLeak: string[];
    /** The Director picks one per session so replays differ. */
    variations: string[];
  };
  twist: {
    defaultTurn: number;
    kind: "stakeholder" | "event";
    text: string;
    stakeholder?: Persona;
    /** Extra document added to the Case File when the twist fires. */
    document?: { title: string; text: string };
  };
  /** Used only if the opener agent fails. */
  fallbackOpener?: string;
};

export type CommitmentTerms = { hours?: number; weeks?: number; percent?: number; amountUsd?: number };

export type Commitment = {
  text: string;
  kind: "free_work" | "discount" | "credit" | "date" | "billable" | "other";
  costUsd: number;
  note: string;
  /** Older sessions omit this; treat missing as firm. */
  firm?: boolean;
  terms?: CommitmentTerms;
  /** Only set on a fresh observation; used when merging and never stored. */
  restatesEarlier?: boolean;
};

export type RubricEntry = {
  turn: number;
  scores: Record<RubricSkill, number>;
  evidence: string;
};

export type TranscriptLine = {
  speaker: Speaker;
  text: string;
  name?: string;
  mood?: Mood;
  assisted?: boolean;
  turn: number;
};

export type Plan = { variation: string; twistTurn: number; focus: string };

export type Debrief = {
  outcome: Outcome;
  retainedUsd: number;
  leakedUsd: number;
  overallScore: number;
  skillAverages: Record<RubricSkill, number>;
  headline: string;
  summary: string;
  keyMoments: { turn: number; title: string; detail: string; impact: "positive" | "negative" }[];
  best?: { turn: number; text: string; why: string; proRewrite: string };
  worst?: { turn: number; text: string; why: string; proRewrite: string };
  strengths: string[];
  improvements: string[];
  nextScenario: { id: string; reason: string };
  managerNote: string;
  hiddenAgenda: { summary: string; goals: { label: string; met: boolean }[]; variation: string };
};
