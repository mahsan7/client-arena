import { graphMermaid } from "@/lib/graph/mermaid";
import { FileReplayClient } from "./FileReplayClient";

export const metadata = { title: "Replay a file · ClientArena" };

export default async function FileReplayPage() {
  const { turn } = await graphMermaid();
  return <FileReplayClient mermaid={turn} />;
}
