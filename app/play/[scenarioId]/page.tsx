import { notFound } from "next/navigation";
import { featuredAvailability } from "@/data/featured";
import { getScenario } from "@/data/scenarios";
import { graphMermaid } from "@/lib/graph/mermaid";
import type { Mode } from "@/lib/types";
import { PlayClient } from "./PlayClient";

export default async function PlayPage({ params, searchParams }: { params: Promise<{ scenarioId: string }>; searchParams: Promise<{ mode?: string }> }) {
  const { scenarioId } = await params;
  const { mode } = await searchParams;
  if (!getScenario(scenarioId)) notFound();
  const { turn } = await graphMermaid();
  const initialMode: Mode = mode === "watch-rookie" || mode === "watch-pro" ? mode : "play";
  return <PlayClient key={`${scenarioId}-${initialMode}`} scenarioId={scenarioId} initialMode={initialMode} mermaid={turn} featured={featuredAvailability(scenarioId)} />;
}
