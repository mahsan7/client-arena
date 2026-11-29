/** Models a player can pick when starting a session. `id` is the model name the LiteLLM proxy exposes. */
export const MODEL_OPTIONS = [
  { id: "claude-haiku", label: "claude-haiku" },
  { id: "claude-sonnet-5-5", label: "claude-sonnet-5-5" },
] as const;

/** Shown under the model dropdown when that model is selected. */
export const MODEL_NOTES: Partial<Record<string, string>> = {
  "claude-sonnet-5-5":
    "claude-haiku works fine for this. claude-sonnet-5-5 is more expensive and consumes more credits, so we recommend using claude-haiku.",
};

export type ModelId = (typeof MODEL_OPTIONS)[number]["id"];

export const DEFAULT_MODEL: ModelId = "claude-haiku";

export const MODEL_HEADER = "x-llm-model";

export const isModelId = (v: unknown): v is ModelId => MODEL_OPTIONS.some((m) => m.id === v);
