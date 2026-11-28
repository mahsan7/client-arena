"use client";

import { useEffect, useRef, useState } from "react";
import { setMockMode, useMockMode } from "@/lib/mockMode";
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
  const mock = useMockMode();
  const label = mock ? "Mock responses" : health === null ? "Checking AI…" : health.llm ? "Live AI online" : health.configured === false ? "No API key" : "Live AI offline";
  const dot = mock ? "bg-violet-400" : health === null ? "bg-ink-600" : health.llm ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-amber-400";
  return (
    <span className="flex items-center gap-2 text-xs text-ink-400" title={!mock && health?.model ? `Model: ${health.model}` : undefined}>
      <span className={cn("h-2 w-2 rounded-full", dot)} />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}

/**
 * Banner under the nav bar. Not dismissible; it goes away when its condition clears.
 * - Mock responses on: violet "not a live LLM" notice (takes priority).
 * - Mock off and live AI offline: amber notice.
 */
export function StatusBanner() {
  const mock = useMockMode();
  const health = useHealth();
  const offline = !mock && health !== null && !health.llm;
  const visible = mock || offline;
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
  if (mock) {
    return (
      <div ref={ref} role="status" className="border-t border-violet-500/30 bg-violet-500/15 px-3 py-1.5 text-center text-xs text-violet-100 sm:text-sm">
        <strong className="font-semibold">Mock mode:</strong> this is not a live LLM. All agent replies are pre-written mock responses. Turn off &ldquo;Mock responses&rdquo; in the header to
        use the live AI.
      </div>
    );
  }
  if (!offline) return null;
  return (
    <div ref={ref} role="status" className="border-t border-amber-500/30 bg-amber-500/15 px-3 py-1.5 text-center text-xs text-amber-100 sm:text-sm">
      <strong className="font-semibold">Live AI is offline:</strong>{" "}
      {health?.configured === false ? "no LLM API key is set, so sessions can't start." : "the model can't be reached right now, so sessions may fail."} Turn on &ldquo;Mock responses&rdquo;
      in the header to try the app without it.
    </div>
  );
}

/** Header switch for canned mock responses. Off by default; the choice is remembered in this browser. */
export function MockToggle() {
  const mock = useMockMode();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={mock}
      onClick={() => setMockMode(!mock)}
      title="Use canned mock responses instead of the live LLM. Works without an API key."
      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs text-ink-300 hover:bg-ink-800 hover:text-ink-100"
    >
      <span className={cn("relative h-4 w-7 rounded-full transition-colors", mock ? "bg-violet-500" : "bg-ink-700")}>
        <span className={cn("absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all", mock ? "left-3.5" : "left-0.5")} />
      </span>
      <span className="whitespace-nowrap">
        Mock<span className="hidden sm:inline"> responses</span>
      </span>
    </button>
  );
}
