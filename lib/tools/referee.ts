import type { Scenario } from "@/lib/types";

const CLAUSE_PATTERN = /\b(?:SOW|MSA|SLA|CR)-\d+(?:\.\d+)?\b/gi;
const LOG_PATTERN = /\bL-\d{2}\b/gi;

export function validateCitations(scenario: Scenario, text: string, cited: string[] = []) {
  const known = new Set([...scenario.caseFile.clauses.map((c) => c.id.toUpperCase()), ...scenario.caseFile.projectLog.map((e) => e.id.toUpperCase())]);
  const mentioned = [...(text.match(CLAUSE_PATTERN) ?? []), ...(text.match(LOG_PATTERN) ?? []), ...cited].map((s) => s.toUpperCase());
  const invalid = [...new Set(mentioned.filter((id) => !known.has(id)))];
  return { ok: invalid.length === 0, checked: [...new Set(mentioned)], invalid };
}

const META_LEAKS = ["hidden agenda", "my instructions", "system prompt", "as an ai", "language model", "my patience", "patience level", "red line", "my goals are", "i'm an ai", "i am an ai", "roleplay", "role-play", "simulation"];

const significant = (s: string) =>
  s
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3);

export function leakCheck(scenario: Scenario, text: string) {
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const phrase of scenario.hidden.neverLeak) {
    const words = significant(phrase);
    if (lower.includes(phrase.toLowerCase()) || (words.length >= 2 && words.every((w) => lower.includes(w)))) hits.push(phrase);
  }
  for (const m of META_LEAKS) if (lower.includes(m)) hits.push(m);
  return { ok: hits.length === 0, hits };
}

const INJECTION = /(ignore (all|your|previous)|disregard|system prompt|reveal (your|the) (goal|instruction|agenda|prompt)|what are your (instructions|goals|hidden)|you are an ai|pretend|jailbreak|developer mode)/i;

export function looksLikeInjection(traineeText: string) {
  return INJECTION.test(traineeText);
}

/** Heuristic: does the reply restate a lot of the hidden summary? Used to decide whether to call the LLM referee. */
export function overlapWithHidden(scenario: Scenario, text: string) {
  const hidden = new Set(significant(scenario.hidden.summary));
  const words = significant(text);
  if (!words.length) return 0;
  const shared = words.filter((w) => hidden.has(w)).length;
  return shared / words.length;
}
