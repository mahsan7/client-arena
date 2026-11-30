"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SessionFileSchema, type SessionEvent, type SessionFile } from "@/lib/session/events";
import { applyEvent, initialState, type SessionState } from "@/lib/session/reducer";

/** The only network call a replay ever makes: one read-only GET. Featured sessions and uploaded files make none. */
export async function fetchSession(id: string): Promise<SessionFile> {
  const res = await fetch(`/api/sessions/${encodeURIComponent(id)}`);
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? `Could not load session (${res.status})`);
  }
  return SessionFileSchema.parse(await res.json());
}

export type Speed = 1 | 2 | 4 | "instant";
export const MAX_GAP_MS = 2000;

/** Precomputes the state after every event, so seeking to any point is instant. */
export function buildStates(events: SessionEvent[]): SessionState[] {
  const out: SessionState[] = [];
  let s = initialState();
  for (const e of events) {
    s = applyEvent(s, e);
    out.push(s);
  }
  return out;
}

export function replayDelay(events: SessionEvent[], index: number, speed: Exclude<Speed, "instant">) {
  const next = events[index + 1];
  if (!next) return 0;
  const prevT = index >= 0 ? events[index].t : next.t;
  const gap = Math.min(MAX_GAP_MS, Math.max(60, next.t - prevT));
  return gap / speed;
}

export type Marker = { index: number; kind: "turn" | "twist" | "critic" | "end"; label: string };

/** `hold` keeps playback from advancing (e.g. while a walkthrough is open) without changing the play/pause state. */
export function useReplay(events: SessionEvent[], opts: { autoplay?: boolean; startAtEnd?: boolean; hold?: boolean } = {}) {
  const hold = opts.hold ?? false;
  const states = useMemo(() => buildStates(events), [events]);
  const [index, setIndex] = useState(opts.startAtEnd ? events.length - 1 : -1);
  const [playing, setPlaying] = useState(opts.autoplay ?? !opts.startAtEnd);
  const [speed, setSpeed] = useState<Speed>(1);
  const atEnd = index >= events.length - 1;

  useEffect(() => {
    if (!playing || atEnd || hold) return;
    if (speed === "instant") {
      const id = setTimeout(() => setIndex(events.length - 1), 0);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setIndex((i) => Math.min(events.length - 1, i + 1)), replayDelay(events, index, speed));
    return () => clearTimeout(id);
  }, [playing, atEnd, hold, index, speed, events]);

  const markers = useMemo<Marker[]>(() => {
    const m: Marker[] = [];
    events.forEach((e, i) => {
      if (e.type === "trainee_message") m.push({ index: i, kind: "turn", label: `Turn ${e.turn}` });
      else if (e.type === "twist_fired") m.push({ index: i, kind: "twist", label: "Twist" });
      else if (e.type === "critic_rejected") m.push({ index: i, kind: "critic", label: "Critic rejection" });
      else if (e.type === "session_ended") m.push({ index: i, kind: "end", label: "Session ended" });
    });
    return m;
  }, [events]);

  const turnStarts = useMemo(() => markers.filter((m) => m.kind === "turn").map((m) => m.index), [markers]);

  const seek = useCallback((i: number) => setIndex(Math.max(-1, Math.min(events.length - 1, i))), [events.length]);
  const nextTurn = useCallback(() => {
    const target = turnStarts.find((i) => i > index);
    seek(target ?? events.length - 1);
  }, [turnStarts, index, seek, events.length]);
  const prevTurn = useCallback(() => {
    const before = turnStarts.filter((i) => i < index);
    seek(before.length >= 2 ? before[before.length - 2] : -1);
  }, [turnStarts, index, seek]);

  const state = index >= 0 ? states[index] : initialState();
  return {
    state,
    index,
    total: events.length,
    playing,
    atEnd,
    speed,
    markers,
    setSpeed,
    play: () => {
      if (atEnd) setIndex(-1);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    seek,
    nextTurn,
    prevTurn,
  };
}
