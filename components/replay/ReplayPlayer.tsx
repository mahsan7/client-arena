"use client";

import Link from "next/link";
import { useState } from "react";
import { getScenario } from "@/data/scenarios";
import { DebriefView } from "@/components/debrief/DebriefView";
import { SessionView } from "@/components/session/SessionView";
import { Badge } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import type { SessionEvent } from "@/lib/session/events";
import { SCHEMA_VERSION } from "@/lib/session/events";
import { useReplay } from "@/lib/sources/replay";
import { downloadFile } from "@/lib/utils";
import { ModelBadge } from "@/components/session/ModelBadge";
import { useSessionTourDone } from "@/components/tour/tours";
import { ReplayControls } from "./ReplayControls";

export type ReplayInput = { session: { id: string; scenarioId: string; mode: string; createdAt?: string; model?: string }; events: SessionEvent[] };

export function ReplayPlayer({ file, mermaid, label, startWithDebrief }: { file: ReplayInput; mermaid: string; label?: string; startWithDebrief?: boolean }) {
  const scenario = getScenario(file.session.scenarioId);
  const tourDone = useSessionTourDone();
  // Don't play the replay behind the first-time walkthrough; it starts once the tour is finished or skipped.
  const r = useReplay(file.events, { startAtEnd: startWithDebrief, autoplay: !startWithDebrief, hold: !startWithDebrief && !tourDone });
  const [showDebrief, setShowDebrief] = useState(Boolean(startWithDebrief));
  const [xray, setXray] = useState(true);
  const model = file.session.model;

  if (!scenario) return <div className="p-10 text-center text-ink-300">This session uses a showdown that no longer exists.</div>;

  const download = () =>
    downloadFile(`clientarena-${file.session.scenarioId}-${file.session.id}.json`, JSON.stringify({ schemaVersion: SCHEMA_VERSION, session: file.session, events: file.events }, null, 1));

  if (showDebrief && r.state.debrief) {
    return (
      <div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 pt-4">
          <Badge tone="sky">Replay · no AI calls</Badge>
          {label && <Badge tone="amber">{label}</Badge>}
          {model && <ModelBadge model={model} />}
          <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setShowDebrief(false)}>
            ← Back to replay
          </Button>
        </div>
        <DebriefView scenario={scenario} state={r.state} onDownloadJson={download} />
      </div>
    );
  }

  return (
    <SessionView
      scenario={scenario}
      state={r.state}
      mermaid={mermaid}
      xray={xray}
      onXray={setXray}
      badges={
        <>
          <Badge tone="sky">Replay · no AI calls</Badge>
          {label && <Badge tone="amber">{label}</Badge>}
          {model && <ModelBadge model={model} />}
        </>
      }
      topBar={
        <>
          <ReplayControlsBar r={r} onDownload={download} />
          {r.atEnd && (
            <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-brand-500/40 bg-brand-500/10 px-3 py-2 text-sm">
              <span>Replay finished.</span>
              {r.state.debrief && (
                <Button size="sm" onClick={() => setShowDebrief(true)}>
                  View debrief
                </Button>
              )}
              <Link href={`/play/${scenario.id}`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
                Play this showdown yourself
              </Link>
            </div>
          )}
        </>
      }
    />
  );
}

function ReplayControlsBar({ r, onDownload }: { r: ReturnType<typeof useReplay>; onDownload: () => void }) {
  return (
    <ReplayControls
      index={r.index}
      total={r.total}
      playing={r.playing}
      speed={r.speed}
      markers={r.markers}
      onPlay={r.play}
      onPause={r.pause}
      onSpeed={r.setSpeed}
      onSeek={r.seek}
      onPrev={r.prevTurn}
      onNext={r.nextTurn}
      right={
        <Button size="sm" variant="ghost" onClick={onDownload} title="Download session JSON">
          ⬇ JSON
        </Button>
      }
    />
  );
}
