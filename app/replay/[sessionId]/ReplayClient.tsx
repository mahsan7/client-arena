"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReplayPlayer } from "@/components/replay/ReplayPlayer";
import { Skeleton } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import type { SessionFile } from "@/lib/session/events";
import { fetchSession } from "@/lib/sources/replay";

export function ReplayClient({
  sessionId,
  featured,
  mermaid,
  startWithDebrief,
  recorded,
}: {
  sessionId: string;
  featured: SessionFile | null;
  mermaid: string;
  startWithDebrief: boolean;
  recorded: boolean;
}) {
  const [file, setFile] = useState<SessionFile | null>(featured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (featured) return;
    let alive = true;
    fetchSession(sessionId)
      .then((f) => alive && setFile(f))
      .catch((err: Error) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, [sessionId, featured]);

  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">Couldn&apos;t load this session</h1>
        <p className="mt-2 text-sm text-ink-400">{error}</p>
        <Link href="/history" className={buttonVariants({ className: "mt-6" })}>
          Back to history
        </Link>
      </div>
    );
  }
  if (!file) {
    return (
      <div className="mx-auto grid max-w-[1600px] gap-3 px-4 py-6 lg:grid-cols-[300px_1fr_400px]">
        <Skeleton className="h-[70vh]" />
        <Skeleton className="h-[70vh]" />
        <Skeleton className="h-[70vh]" />
      </div>
    );
  }
  if (file.events.length === 0) {
    return <div className="mx-auto max-w-md px-4 py-24 text-center text-ink-300">This session was abandoned before anything happened.</div>;
  }
  return <ReplayPlayer file={file} mermaid={mermaid} label={recorded ? "Recorded session · live AI unavailable" : featured ? "Featured session" : undefined} startWithDebrief={startWithDebrief} />;
}
