import { clsx, type ClassValue } from "clsx";
import type { CSSProperties } from "react";
import { twMerge } from "tailwind-merge";
import type { Commitment } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Inline style for the `tint-text` class, which darkens the color in light mode. */
export const tint = (color: string) => ({ "--tint": color }) as CSSProperties;

export const usd = (n: number | undefined) => (n == null ? "—" : `$${Math.round(n).toLocaleString("en-US")}`);

export function commitmentCostLabel(c: Commitment) {
  if (c.costUsd > 0) return usd(c.costUsd);
  if (c.firm === false) return "not firm";
  return c.kind === "billable" ? "billed" : "$0";
}

export const usdShort = (n: number) => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`);

export function formatDuration(ms: number) {
  if (!ms || ms < 0) return "—";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m ${s % 60}s` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function downloadFile(name: string, content: string, type = "application/json") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
