import { Badge } from "@/components/ui/primitives";

/** Shows which LLM ran a session. */
export function ModelBadge({ model }: { model: string }) {
  return (
    <Badge tone="neutral" title={`Played with ${model}`}>
      🧠 {model}
    </Badge>
  );
}
