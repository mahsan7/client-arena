"use client";

import { useState } from "react";
import { ReplayPlayer } from "@/components/replay/ReplayPlayer";
import { Card } from "@/components/ui/primitives";
import { SessionFileSchema, upgradeEvents, type SessionFile } from "@/lib/session/events";

/** Replays a downloaded session JSON entirely in the browser: no network requests at all. */
export function FileReplayClient({ mermaid }: { mermaid: string }) {
  const [file, setFile] = useState<SessionFile | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    try {
      const raw = JSON.parse(await f.text()) as { schemaVersion?: number; events?: unknown[] };
      const upgraded = { ...raw, events: upgradeEvents(raw.events ?? [], raw.schemaVersion ?? 1) };
      setFile(SessionFileSchema.parse(upgraded));
    } catch (err) {
      setError(`Not a valid ClientArena session file: ${(err as Error).message.slice(0, 200)}`);
    }
  };

  if (file) return <ReplayPlayer file={file} mermaid={mermaid} label="From file" />;

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-2xl font-semibold">Replay a session file</h1>
      <p className="mt-2 text-sm text-ink-400">Pick a JSON file downloaded from ClientArena. It replays entirely in your browser: nothing is uploaded, no AI is called.</p>
      <Card className="mt-6 p-6">
        <label
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-600 p-10 text-sm text-ink-300 hover:border-brand-500"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void onFile(e.dataTransfer.files[0]);
          }}
        >
          <span className="text-3xl">⬆</span>
          Drop a session .json here or click to choose
          <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>
        {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
      </Card>
    </div>
  );
}
