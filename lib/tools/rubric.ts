import type { RubricSkill } from "@/lib/types";
import { RUBRIC_SKILLS } from "@/lib/types";

/** Normalizes model scores to integers 0–4 and returns the average. */
export function scoreRubric(raw: Partial<Record<string, number>>) {
  const scores = {} as Record<RubricSkill, number>;
  for (const k of RUBRIC_SKILLS) {
    const v = Number(raw[k] ?? 2);
    scores[k] = Math.max(0, Math.min(4, Math.round(Number.isFinite(v) ? v : 2)));
  }
  const avg = RUBRIC_SKILLS.reduce((s, k) => s + scores[k], 0) / RUBRIC_SKILLS.length;
  return { scores, average: Math.round(avg * 100) / 100 };
}
