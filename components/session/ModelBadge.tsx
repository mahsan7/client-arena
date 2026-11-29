import { Badge } from "@/components/ui/primitives";

/** Shows which LLM ran a session. "mock" means the canned offline responses, not a real model. */
export function ModelBadge({ model }: { model: string }) {
  return (
    <Badge tone="neutral" title={model === "mock" ? "Played with mock responses (no real model)" : `Played with ${model}`}>
      🧠 {model === "mock" ? "Mock responses" : model}
    </Badge>
  );
}
