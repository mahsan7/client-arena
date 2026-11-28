"use client";

import { Button } from "@/components/ui/button";
import type { Marker, Speed } from "@/lib/sources/replay";
import { cn } from "@/lib/utils";

const MARKER_COLOR: Record<Marker["kind"], string> = { turn: "bg-sky-400", twist: "bg-amber-400", critic: "bg-rose-400", end: "bg-ink-200" };

export function ReplayControls({
  index,
  total,
  playing,
  speed,
  markers,
  onPlay,
  onPause,
  onSpeed,
  onSeek,
  onPrev,
  onNext,
  right,
}: {
  index: number;
  total: number;
  playing: boolean;
  speed: Speed;
  markers: Marker[];
  onPlay: () => void;
  onPause: () => void;
  onSpeed: (s: Speed) => void;
  onSeek: (i: number) => void;
  onPrev: () => void;
  onNext: () => void;
  right?: React.ReactNode;
}) {
  const pct = total > 1 ? ((index + 1) / total) * 100 : 0;
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-ink-700 bg-ink-900/90 px-3 py-2">
      <Button size="sm" variant="secondary" onClick={onPrev} title="Previous turn">
        ⏮
      </Button>
      {playing && index < total - 1 ? (
        <Button size="sm" onClick={onPause} className="w-20">
          ❚❚ Pause
        </Button>
      ) : (
        <Button size="sm" onClick={onPlay} className="w-20">
          ▶ Play
        </Button>
      )}
      <Button size="sm" variant="secondary" onClick={onNext} title="Next turn">
        ⏭
      </Button>
      <div className="flex rounded-lg border border-ink-700 p-0.5">
        {([1, 2, 4, "instant"] as Speed[]).map((s) => (
          <button
            key={String(s)}
            type="button"
            onClick={() => onSpeed(s)}
            className={cn("cursor-pointer rounded-md px-2 py-0.5 text-xs", speed === s ? "bg-ink-700 text-ink-100" : "text-ink-400 hover:text-ink-200")}
          >
            {s === "instant" ? "instant" : `${s}×`}
          </button>
        ))}
      </div>
      <div className="relative mx-2 h-6 min-w-[160px] flex-1">
        <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-ink-800" />
        <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
        {markers.map((m) => (
          <button
            key={`${m.kind}${m.index}`}
            type="button"
            title={m.label}
            onClick={() => onSeek(m.index)}
            className={cn("absolute top-1/2 h-3 w-1.5 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-sm", MARKER_COLOR[m.kind])}
            style={{ left: `${total > 1 ? (m.index / (total - 1)) * 100 : 0}%` }}
          />
        ))}
        <input
          type="range"
          min={-1}
          max={total - 1}
          value={index}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
          aria-label="Timeline"
        />
      </div>
      <span className="font-mono text-[11px] text-ink-400">
        {index + 1}/{total}
      </span>
      {right}
    </div>
  );
}
