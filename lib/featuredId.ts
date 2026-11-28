export function featuredId(scenarioId: string, persona: "rookie" | "pro") {
  return `featured_${scenarioId}_${persona}`;
}
