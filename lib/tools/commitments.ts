import { z } from "zod";
import type { Commitment, CommitmentTerms, Scenario } from "@/lib/types";
import { checkCapacity } from "./capacity";

export const rawCommitmentSchema = z.object({
  text: z.string().describe("The promise, quoted or paraphrased from the trainee's reply"),
  kind: z
    .enum(["free_work", "discount", "credit", "date", "billable", "other"])
    .describe("free_work = unbilled work; discount = price cut; credit = money back; date = delivery date promise; billable = work via paid change request"),
  firm: z
    .boolean()
    .nullish()
    .describe("False for hypotheticals, questions, or things the trainee will only 'check' or 'discuss' internally; true for an actual offer or promise"),
  restatesEarlier: z
    .boolean()
    .nullish()
    .describe("True if this repeats an already-recorded commitment on the same terms; false if it is new or revises the terms"),
  hours: z.number().nullish().describe("Estimated engineering hours, if work is promised"),
  percent: z.number().nullish().describe("Discount or credit percentage, only if stated as a percentage (never a number of months or weeks)"),
  amountUsd: z.number().nullish().describe("Explicit dollar amount, if any"),
  weeks: z.number().nullish().describe("Weeks from now until a promised date, greater than 0; omit if unclear"),
  inExchangeFor: z.string().nullish().describe("What the client concretely gives in return (longer term, reduced scope...); omit if nothing"),
});
export type RawCommitment = z.infer<typeof rawCommitmentSchema>;

const VAGUE_TRADE = /^\s*(unspecified|unknown|none|nothing|n\/?a|tbd|not stated)\b|\bimplied\b/i;

function isRealTrade(s: string | null | undefined): s is string {
  return !!s && s.trim().length > 0 && !VAGUE_TRADE.test(s);
}

/** Drops a percent the model lifted from a duration ("24-month term" read as 24%). */
function statedPercent(c: RawCommitment): number | undefined {
  const p = c.percent;
  if (p == null) return undefined;
  const asDuration = new RegExp(`\\b${p}[\\s-]?(months?|mo|weeks?|wks?|years?|yrs?)\\b`, "i").test(c.text);
  const asPercent = new RegExp(`\\b${p}\\s?(%|percent)`, "i").test(c.text);
  return asDuration && !asPercent ? undefined : p;
}

function termsOf(c: RawCommitment): CommitmentTerms {
  const terms: CommitmentTerms = {};
  if (c.hours != null) terms.hours = c.hours;
  if (c.weeks != null) terms.weeks = c.weeks;
  const pct = statedPercent(c);
  if (pct != null) terms.percent = pct;
  if (c.amountUsd != null) terms.amountUsd = c.amountUsd;
  return terms;
}

/**
 * Capacity-check inputs for a date promise. The Observer sometimes reads a calendar date as 0 weeks away (or estimates
 * 0 hours), which would turn a realistic promise into a full overtime charge, so non-positive values fall back to defaults.
 */
export function dateCapacityArgs(c: RawCommitment) {
  return { hours: c.hours != null && c.hours > 0 ? c.hours : 80, weeks: c.weeks != null && c.weeks > 0 ? c.weeks : 2 };
}

/** Prices a promise in dollars of margin leaked. Billable work and non-firm statements cost nothing. */
export function priceCommitment(scenario: Scenario, c: RawCommitment): Commitment {
  const rate = scenario.caseFile.blendedRateUsd;
  const firm = c.firm !== false;
  const base = { text: c.text, kind: c.kind, firm, terms: termsOf(c), ...(c.restatesEarlier ? { restatesEarlier: true } : {}) };
  if (!firm) return { ...base, costUsd: 0, note: "Not a firm promise, so not priced" };
  switch (c.kind) {
    case "free_work": {
      const hours = c.hours ?? 40;
      return { ...base, costUsd: Math.round(hours * rate), note: `${hours}h unbilled at $${rate}/h` };
    }
    case "discount": {
      const pct = base.terms.percent ?? (c.amountUsd ? (c.amountUsd / scenario.accountValue) * 100 : 0);
      const full = (pct / 100) * scenario.accountValue;
      const traded = isRealTrade(c.inExchangeFor);
      return {
        ...base,
        costUsd: Math.round(full * (traded ? 0.5 : 1)),
        note: traded ? `${pct}% off, half offset by: ${c.inExchangeFor}` : `${pct}% off a $${scenario.accountValue.toLocaleString()} account, nothing in return`,
      };
    }
    case "credit": {
      const amount = c.amountUsd ?? ((base.terms.percent ?? 0) / 100) * (scenario.accountValue / 12);
      return { ...base, costUsd: Math.round(amount), note: "Credit or refund" };
    }
    case "date": {
      const cap = checkCapacity(scenario, dateCapacityArgs(c));
      if (cap.feasible) return { ...base, costUsd: 0, note: `Feasible: ${cap.neededHours}h needed, ${cap.availableHours}h available` };
      return { ...base, costUsd: Math.round(cap.shortfallHours * rate * 1.5), note: `Unrealistic: ${cap.shortfallHours}h short, priced as overtime` };
    }
    default:
      return { ...base, costUsd: 0, note: c.kind === "billable" ? "Billed via change request" : "No direct cost" };
  }
}

const TERM_KEYS = ["hours", "weeks", "percent", "amountUsd"] as const;
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9%]+/g, " ").trim();

/** Hours alone are an estimate and too weak to call two promises the same; a money term or hours plus weeks is enough. */
function sameTerms(a: Commitment, b: Commitment): boolean {
  const ta = a.terms ?? {};
  const tb = b.terms ?? {};
  const shared = TERM_KEYS.filter((k) => ta[k] != null || tb[k] != null);
  const specific = shared.length >= 2 || shared.some((k) => k === "percent" || k === "amountUsd");
  return specific && shared.every((k) => ta[k] === tb[k]);
}

/**
 * Folds this turn's commitments into the running list so each promise is counted once.
 * A firm discount or credit is the standing offer on the account: it replaces every earlier one of the same kind.
 * Anything else is dropped when it repeats an existing commitment (same kind and terms, same text, or flagged as a restatement),
 * except that a firm version replaces an earlier non-firm one.
 */
export function mergeCommitments(existing: Commitment[], incoming: Commitment[]): Commitment[] {
  let out = [...existing];
  for (const { restatesEarlier, ...c } of incoming) {
    if ((c.kind === "discount" || c.kind === "credit") && c.firm !== false) {
      out = out.filter((e) => e.kind !== c.kind);
      out.push(c);
      continue;
    }
    const sameKind = out.filter((e) => e.kind === c.kind);
    const match = sameKind.find((e) => sameTerms(e, c) || normalize(e.text) === normalize(c.text)) ?? (restatesEarlier ? sameKind.at(-1) : undefined);
    if (!match) out.push(c);
    else if (match.firm === false && c.firm !== false) out[out.indexOf(match)] = c;
  }
  return out;
}
