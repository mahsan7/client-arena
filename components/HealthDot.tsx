"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type Health = { llm: boolean; model?: string } | null;

let cached: Promise<Health> | null = null;
export function fetchHealth(): Promise<Health> {
  cached ??= fetch("/api/health")
    .then((r) => r.json() as Promise<{ llm: boolean; model?: string }>)
    .catch(() => ({ llm: false }));
  return cached;
}

export function useHealth() {
  const [health, setHealth] = useState<Health>(null);
  useEffect(() => {
    let alive = true;
    fetchHealth().then((h) => alive && setHealth(h));
    return () => {
      alive = false;
    };
  }, []);
  return health;
}

export function HealthDot() {
  const health = useHealth();
  const label = health === null ? "Checking AI…" : health.llm ? "Live AI online" : "Recorded mode";
  return (
    <span className="flex items-center gap-2 text-xs text-ink-400" title={health?.model ? `Model: ${health.model}` : undefined}>
      <span className={cn("h-2 w-2 rounded-full", health === null ? "bg-ink-600" : health.llm ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-amber-400")} />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}
