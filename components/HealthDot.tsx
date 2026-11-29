"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type Health = { llm: boolean; configured?: boolean; model?: string } | null;

let cached: Promise<Health> | null = null;
export function fetchHealth(): Promise<Health> {
  cached ??= fetch("/api/health")
    .then((r) => r.json() as Promise<{ llm: boolean; configured?: boolean; model?: string }>)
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
  const label = health === null ? "Checking AI…" : health.llm ? "Live AI online" : health.configured === false ? "No API key" : "Live AI offline";
  const dot = health === null ? "bg-ink-600" : health.llm ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-amber-400";
  return (
    <span className="flex items-center gap-2 text-xs text-ink-400" title={health?.model ? `Model: ${health.model}` : undefined}>
      <span className={cn("h-2 w-2 rounded-full", dot)} />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}

/**
 * Banner under the nav bar. Not dismissible; it goes away when its condition clears.
 * Shown only while the live AI is offline.
 */
export function StatusBanner() {
  const health = useHealth();
  const visible = health !== null && !health.llm;
  const ref = useRef<HTMLDivElement>(null);
  // Publish the banner's height so full-height views (the live session) can subtract it.
  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!visible || !el) {
      root.style.removeProperty("--banner-h");
      return;
    }
    const update = () => root.style.setProperty("--banner-h", `${el.offsetHeight}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--banner-h");
    };
  }, [visible]);
  if (!visible) return null;
  return (
    <div ref={ref} role="status" className="border-t border-amber-500/30 bg-amber-500/15 px-3 py-1.5 text-center text-xs text-amber-100 sm:text-sm">
      <strong className="font-semibold">Live AI is offline:</strong>{" "}
      {health?.configured === false ? "no LLM API key is set, so sessions can't start." : "the model can't be reached right now, so sessions may fail."} You can still replay saved sessions from History.
    </div>
  );
}