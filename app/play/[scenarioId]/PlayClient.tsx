"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getScenario } from "@/data/scenarios";
import { useRouter } from "next/navigation";
import { DebriefView } from "@/components/debrief/DebriefView";
import { useHealth } from "@/components/HealthDot";
import { SessionView } from "@/components/session/SessionView";
import { ModelBadge } from "@/components/session/ModelBadge";
import { useSessionTourDone } from "@/components/tour/tours";
import { featuredId } from "@/lib/featuredId";
import { Avatar, Badge, Card, Tabs } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { SCHEMA_VERSION, type SessionEvent } from "@/lib/session/events";
import { applyEvent, initialState, toWireState, type SessionState } from "@/lib/session/reducer";
import { NO_KEY_MESSAGE } from "@/lib/messages";
import { streamPost } from "@/lib/sources/live";
import { DEFAULT_MODEL, MODEL_NOTES, MODEL_OPTIONS, isModelId, type ModelId } from "@/lib/models";
import type { Mode } from "@/lib/types";
import { cn, downloadFile, usd } from "@/lib/utils";
import { markHistoryChanged, visitorId } from "@/lib/visitor";

type Phase = "briefing" | "starting" | "session" | "debrief";

export function PlayClient({
  scenarioId,
  initialMode,
  mermaid,
  featured,
}: {
  scenarioId: string;
  initialMode: Mode;
  mermaid: string;
  featured: { rookie: boolean; pro: boolean };
}) {
  const scenario = getScenario(scenarioId)!;
  const router = useRouter();
  const health = useHealth();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [llmModel, setLlmModel] = useState<ModelId>(DEFAULT_MODEL);
  /** What the server actually ran this session on (the pick or the server default). */
  const [sessionModel, setSessionModel] = useState<string | undefined>();
  const [phase, setPhase] = useState<Phase>("briefing");
  const [state, setState] = useState<SessionState>(initialState);
  const ref = useRef<SessionState>(state);
  const events = useRef<SessionEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState<{ message: string; retry?: () => void } | null>(null);
  const [saved, setSaved] = useState(true);
  const [xray, setXray] = useState(initialMode !== "play");
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const watchRunning = useRef(false);
  const retryRef = useRef<{ send: (t: string, a: boolean) => Promise<boolean>; debrief: () => Promise<void>; watch: () => Promise<void> } | null>(null);

  const apply = useCallback((e: SessionEvent) => {
    events.current.push(e);
    ref.current = applyEvent(ref.current, e);
    setState(ref.current);
  }, []);

  const noteSaved = (meta: Record<string, unknown>) => {
    if (meta.saved === false) setSaved(false);
    else markHistoryChanged();
  };

  const persona = mode === "watch-pro" ? "pro" : "rookie";

  const switchToRecorded = useCallback(
    (reason: string) => {
      const preferred = mode === "watch-pro" ? "pro" : "rookie";
      const pick = featured[preferred] ? preferred : featured.pro ? "pro" : featured.rookie ? "rookie" : null;
      if (pick) {
        router.push(`/replay/${featuredId(scenarioId, pick)}?recorded=1`);
        return true;
      }
      setError({ message: reason });
      setPhase("briefing");
      return false;
    },
    [scenarioId, mode, featured, router],
  );

  const runDebrief = useCallback(async () => {
    setPhase("debrief");
    const r = await streamPost("/api/debrief", { state: toWireState(ref.current) }, apply, { model: llmModel });
    if (!r.ok) setError({ message: `Debrief failed: ${r.error}`, retry: () => void retryRef.current?.debrief() });
    else noteSaved(r.meta);
  }, [apply, llmModel]);

  const sendTurn = useCallback(
    async (text: string, assisted: boolean): Promise<boolean> => {
      const before = ref.current;
      const beforeEvents = events.current.length;
      setBusy(true);
      setError(null);
      const r = await streamPost("/api/turn", { state: toWireState(before), message: text, assisted }, apply, { model: llmModel });
      setBusy(false);
      if (!r.ok) {
        ref.current = before;
        events.current = events.current.slice(0, beforeEvents);
        setState(before);
        setError({ message: `Your message wasn't delivered: ${r.error}`, retry: () => void retryRef.current?.send(text, assisted) });
        return false;
      }
      noteSaved(r.meta);
      if (ref.current.status === "ended") await runDebrief();
      return true;
    },
    [apply, runDebrief, llmModel],
  );

  const watchLoop = useCallback(async () => {
    if (watchRunning.current) return;
    watchRunning.current = true;
    try {
      while (ref.current.status === "live" && !pausedRef.current) {
        setBusy(true);
        const r = await streamPost("/api/trainee", { state: toWireState(ref.current), persona }, apply, { model: llmModel });
        if (!r.ok || typeof r.meta.traineeText !== "string") {
          setBusy(false);
          if (!switchToRecorded(`The live AI is unavailable (${r.ok ? "no reply" : r.error}).`)) setError({ message: "Trainee Bot failed.", retry: () => void retryRef.current?.watch() });
          return;
        }
        noteSaved(r.meta);
        const ok = await sendTurn(r.meta.traineeText, false);
        if (!ok) return;
      }
    } finally {
      watchRunning.current = false;
      setBusy(false);
    }
  }, [apply, persona, sendTurn, switchToRecorded, llmModel]);

  const start = useCallback(async () => {
    setError(null);
    if (health?.configured === false) {
      setError({ message: NO_KEY_MESSAGE });
      return;
    }
    if (mode !== "play" && health && !health.llm) {
      switchToRecorded("Live AI is offline.");
      return;
    }
    setPhase("starting");
    setSessionModel(undefined);
    events.current = [];
    ref.current = initialState();
    setState(ref.current);
    const r = await streamPost("/api/session/start", { scenarioId, mode, visitorId: visitorId() }, apply, { model: llmModel });
    if (!r.ok) {
      if (mode !== "play" && r.status !== 503 && switchToRecorded(r.error)) return;
      setPhase("briefing");
      setError({ message: r.error });
      return;
    }
    noteSaved(r.meta);
    if (typeof r.meta.model === "string") setSessionModel(r.meta.model);
    setPhase("session");
  }, [apply, health, mode, scenarioId, switchToRecorded, llmModel]);

  useEffect(() => {
    retryRef.current = { send: sendTurn, debrief: runDebrief, watch: watchLoop };
  }, [sendTurn, runDebrief, watchLoop]);

  // On a first session the bots wait until the walkthrough is finished or skipped, so nothing plays out behind it.
  const tourDone = useSessionTourDone();

  useEffect(() => {
    if (phase === "session" && mode !== "play" && state.status === "live" && !paused && tourDone && !watchRunning.current) void watchLoop();
  }, [phase, mode, state.status, paused, tourDone, watchLoop]);

  const draft = useCallback(async () => {
    setDrafting(true);
    const r = await streamPost("/api/coach", { state: toWireState(ref.current), kind: "draft" }, apply, { model: llmModel });
    setDrafting(false);
    if (!r.ok) setError({ message: `Coach unavailable: ${r.error}` });
    else noteSaved(r.meta);
  }, [apply, llmModel]);

  const downloadJson = () =>
    downloadFile(
      `clientarena-${scenarioId}-${ref.current.sessionId}.json`,
      JSON.stringify({ schemaVersion: SCHEMA_VERSION, session: { id: ref.current.sessionId, scenarioId, mode, createdAt: new Date(ref.current.startedAt).toISOString(), model: sessionModel }, events: events.current }, null, 1),
    );

  if (phase === "briefing" || phase === "starting") {
    return (
      <Briefing
        scenarioId={scenarioId}
        mode={mode}
        setMode={setMode}
        llmModel={llmModel}
        setLlmModel={setLlmModel}
        starting={phase === "starting"}
        onStart={start}
        error={error?.message}
        keyMissing={health?.configured === false}
        hasRecorded={featured.pro || featured.rookie}
      />
    );
  }

  const errorBar = error && (
    <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
      <span className="flex-1">{error.message}</span>
      {error.retry && (
        <Button size="sm" variant="secondary" onClick={error.retry}>
          Retry
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={() => setError(null)}>
        Dismiss
      </Button>
    </div>
  );

  if (phase === "debrief" && state.debrief) {
    return (
      <div>
        {errorBar && <div className="mx-auto max-w-6xl px-4 pt-4">{errorBar}</div>}
        <DebriefView
          scenario={scenario}
          state={state}
          onDownloadJson={downloadJson}
          replayHref={saved ? `/replay/${state.sessionId}` : undefined}
          onViewTranscript={() => setPhase("session")}
        />
      </div>
    );
  }

  const ended = state.status === "ended";
  return (
    <SessionView
      scenario={scenario}
      state={state}
      mermaid={mermaid}
      xray={xray}
      onXray={setXray}
      badges={
        <>
          {sessionModel && <ModelBadge model={sessionModel} />}
          {!saved && (
            <Badge tone="amber" title="Recording failed; you can still download the session JSON.">
              not saved
            </Badge>
          )}
        </>
      }
      topBar={
        <>
          {errorBar}
          {mode !== "play" && !ended && (
            <div className="mb-2 flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/5 px-3 py-2 text-xs text-sky-200">
              <span>🤖 Trainee Bot is playing as a {persona === "pro" ? "Pro" : "Rookie"}. Every agent call below is live.</span>
              <Button
                size="sm"
                variant="secondary"
                className="ml-auto"
                onClick={() => {
                  pausedRef.current = !paused;
                  setPaused(!paused);
                }}
              >
                {paused ? "▶ Resume" : "❚❚ Pause after this turn"}
              </Button>
            </div>
          )}
          {ended && (
            <div className="mb-2 flex items-center gap-2 rounded-xl border border-brand-500/40 bg-brand-500/10 px-3 py-2 text-sm">
              <span>Session over.</span>
              {state.debrief ? (
                <Button size="sm" onClick={() => setPhase("debrief")}>
                  View debrief
                </Button>
              ) : (
                <span className="text-ink-300">Generating your debrief…</span>
              )}
            </div>
          )}
        </>
      }
      live={
        mode === "play"
          ? {
              onSend: (t, a) => void sendTurn(t, a),
              onDraft: () => void draft(),
              busy,
              drafting,
              canType: !busy && !ended && state.status === "live",
              placeholder: busy ? "Agents are working…" : ended ? "Session over" : undefined,
            }
          : undefined
      }
    />
  );
}

function Briefing({
  scenarioId,
  mode,
  setMode,
  llmModel,
  setLlmModel,
  starting,
  onStart,
  error,
  keyMissing,
  hasRecorded,
}: {
  scenarioId: string;
  mode: Mode;
  setMode: (m: Mode) => void;
  llmModel: ModelId;
  setLlmModel: (m: ModelId) => void;
  starting: boolean;
  onStart: () => void;
  error?: string;
  keyMissing: boolean;
  hasRecorded: boolean;
}) {
  const s = getScenario(scenarioId)!;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/scenarios" className="text-sm text-ink-400 hover:text-ink-200">
        ← All showdowns
      </Link>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="violet">{s.category}</Badge>
            <Badge tone="neutral">Briefing</Badge>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">{s.title}</h1>
          <p className="mt-2 text-ink-300">{s.tagline}</p>

          <Card className="mt-6 space-y-4 p-5 text-sm leading-relaxed">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-400">You are</div>
              <p className="mt-1 text-ink-100">{s.briefing.yourRole}</p>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-400">The situation</div>
              <p className="mt-1 text-ink-200">{s.briefing.situation}</p>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-400">Your goal</div>
              <p className="mt-1 text-ink-200">{s.briefing.yourGoal}</p>
            </div>
            <div className="flex flex-wrap gap-6 border-t border-ink-800 pt-4">
              <div>
                <div className="text-xs text-ink-400">Account value at risk</div>
                <div className="text-xl font-semibold text-ink-100">{usd(s.accountValue)}/yr</div>
              </div>
              <div>
                <div className="text-xs text-ink-400">Turns</div>
                <div className="text-xl font-semibold text-ink-100">6 max</div>
              </div>
              <div>
                <div className="text-xs text-ink-400">Who speaks first</div>
                <div className="text-xl font-semibold text-ink-100">{s.firstSpeaker === "client" ? s.client.name.split(" ")[0] : "You"}</div>
              </div>
            </div>
          </Card>
          <p className="mt-3 text-xs text-ink-400">
            The full Case File (contract clauses, project log, team capacity, rate card) stays open beside the chat. The client&apos;s hidden agenda is not shown,
            and it&apos;s revealed in the debrief.
          </p>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar initials={s.client.initials} color={s.client.color} size={52} />
              <div>
                <div className="font-semibold">{s.client.name}</div>
                <div className="text-sm text-ink-400">{s.client.role}</div>
              </div>
            </div>
            <p className="mt-3 text-sm text-ink-300">{s.client.persona.split(".")[0]}.</p>
          </Card>

          <Card className="p-5">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">Mode</div>
            <Tabs
              value={mode}
              onChange={setMode}
              items={[
                { value: "play", label: "Play" },
                { value: "watch-rookie", label: "Watch Rookie" },
                { value: "watch-pro", label: "Watch Pro" },
              ]}
            />
            <p className="mt-3 text-sm text-ink-300">
              {mode === "play"
                ? "You negotiate. The Coach whispers a tip before each reply, and can draft one for you."
                : `A Trainee Bot plays the account manager as a ${mode === "watch-pro" ? "Pro using the playbook" : "Rookie who gets defensive and over-promises"}. X-Ray is on so you can see the client's hidden state.`}
            </p>
            <label htmlFor="llm-model" className="mb-1.5 mt-4 block text-xs font-semibold uppercase tracking-wider text-ink-400">
              Model
            </label>
            <select
              id="llm-model"
              value={llmModel}
              onChange={(e) => isModelId(e.target.value) && setLlmModel(e.target.value)}
              disabled={starting}
              className="w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-ink-100 focus:border-brand-500 focus:outline-none disabled:opacity-60"
            >
              {MODEL_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            {MODEL_NOTES[llmModel] && (
              <p role="note" className="mt-2 text-xs text-amber-300">
                {MODEL_NOTES[llmModel]}
              </p>
            )}
            <Button size="lg" className="mt-4 w-full" onClick={onStart} disabled={starting}>
              {starting ? "Director is setting the stage…" : mode === "play" ? "Start session" : "Start watching"}
            </Button>
            {starting && <StartingVerb />}
            {keyMissing && !error && (
              <p className="mt-3 text-xs text-amber-300">
                No LLM API key is set, so sessions can&apos;t start.{" "}
                {hasRecorded ? (
                  <Link href={`/replay/${featuredId(scenarioId, "pro")}?recorded=1`} className="underline">
                    Or watch a recorded session.
                  </Link>
                ) : null}
              </p>
            )}
            {error && <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-xs text-rose-200">{error}</p>}
            <p className={cn("mt-3 text-[11px] text-ink-400")}>Sessions are saved and shown in public history. Don&apos;t enter real client, company or personal information.</p>
          </Card>
          <Link href="/history" className={cn(buttonVariants({ variant: "ghost" }), "w-full")}>
            Or replay someone else&apos;s session →
          </Link>
        </div>
      </div>
    </div>
  );
}

const STARTING_VERBS = [
  "Architecting",
  "Bootstrapping",
  "Calculating",
  "Computing",
  "Crystallizing",
  "Hashing",
  "Tinkering",
  "Gitifying",
  "Baking",
  "Brewing",
  "Simmering",
  "Marinating",
  "Fermenting",
  "Caramelizing",
  "Julienning",
  "Flambeing",
  "Kneading",
];

function randomVerb(exclude?: string) {
  const pool = STARTING_VERBS.filter((v) => v !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

function StartingVerb() {
  const [verb, setVerb] = useState(() => randomVerb());
  useEffect(() => {
    const id = setInterval(() => setVerb((v) => randomVerb(v)), 1800);
    return () => clearInterval(id);
  }, []);
  return (
    <p role="status" aria-live="polite" className="mt-3 flex items-center justify-center gap-2 text-sm text-ink-300">
      <span className="animate-pulse text-brand-400" aria-hidden>
        ✻
      </span>
      <span>{verb}…</span>
    </p>
  );
}
