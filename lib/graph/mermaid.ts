import { debriefGraph } from "./debriefGraph";
import { startGraph } from "./startGraph";
import { turnGraph } from "./turnGraph";

export type GraphDiagrams = { turn: string; start: string; debrief: string };

/** Mermaid generated from the compiled LangGraph graphs, so the diagram is the real orchestration. */
export async function graphMermaid(): Promise<GraphDiagrams> {
  const [turn, start, debrief] = await Promise.all(
    [turnGraph, startGraph, debriefGraph].map(async (g) => (await g.getGraphAsync()).drawMermaid({ withStyles: false })),
  );
  return { turn, start, debrief };
}
