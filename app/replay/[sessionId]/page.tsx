import { getFeatured } from "@/data/featured";
import { graphMermaid } from "@/lib/graph/mermaid";
import { ReplayClient } from "./ReplayClient";

export default async function ReplayPage({ params, searchParams }: { params: Promise<{ sessionId: string }>; searchParams: Promise<{ view?: string; recorded?: string }> }) {
  const { sessionId } = await params;
  const { view, recorded } = await searchParams;
  const { turn } = await graphMermaid();
  const featured = getFeatured(sessionId) ?? null;
  return <ReplayClient sessionId={sessionId} featured={featured} mermaid={turn} startWithDebrief={view === "debrief"} recorded={recorded === "1"} />;
}
