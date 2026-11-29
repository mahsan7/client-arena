import type { AgentName } from "@/lib/session/events";

export const AGENT_META: Record<AgentName, { label: string; color: string; emoji: string; role: string }> = {
  director: { label: "Director", color: "#a78bfa", emoji: "🎬", role: "Orchestrates the session: twists, stakeholders, when to end." },
  client: { label: "Client", color: "#f472b6", emoji: "🧑‍💼", role: "Role-plays the client with a hidden agenda, patience and red lines." },
  stakeholder: { label: "Stakeholder", color: "#38bdf8", emoji: "👔", role: "Second persona spawned mid-session (CFO, CTO, founder)." },
  observer: { label: "Observer", color: "#34d399", emoji: "🔍", role: "Scores each reply on a 5-skill rubric and prices every promise." },
  referee: { label: "Referee", color: "#f87171", emoji: "🛡️", role: "Critic: catches invented facts, agenda leaks and prompt injection." },
  coach: { label: "Coach", color: "#facc15", emoji: "🎧", role: "Whispers the next move from a negotiation playbook." },
  debrief: { label: "Debrief Analyst", color: "#fb923c", emoji: "📋", role: "Finds key moments, writes pro rewrites and the report card." },
  trainee: { label: "Trainee Bot", color: "#60a5fa", emoji: "🤖", role: "Watch mode: plays the account manager as Rookie or Pro." },
  engine: { label: "Engine", color: "#94a3b8", emoji: "⚙️", role: "Plain code: patience and outcome engines (no LLM)." },
};

export const AGENT_TOOLS: Partial<Record<AgentName, string[]>> = {
  director: ["inject_twist", "spawn_stakeholder", "end_session"],
  client: ["lookup_contract", "check_project_log", "request_escalation"],
  stakeholder: ["lookup_contract", "check_project_log", "request_escalation"],
  observer: ["score_rubric", "price_commitment", "check_capacity"],
  referee: ["validate_citations", "leak_check"],
  coach: ["search_playbook"],
  debrief: ["compute_outcome"],
  trainee: [],
};

export const AGENT_RUNS: Partial<Record<AgentName, string>> = {
  director: "Start + every turn",
  client: "Every turn",
  stakeholder: "After the twist",
  observer: "Every turn",
  referee: "Every turn",
  coach: "After each client reply",
  debrief: "End of session",
  trainee: "Watch mode",
};

export const NODE_LABELS: Record<string, string> = {
  observer: "🔍 Observer",
  director: "🎬 Director",
  patienceEngine: "⚙️ Patience engine",
  client: "🧑‍💼 Client",
  stakeholder: "👔 Stakeholder",
  referee: "🛡️ Referee",
  coach: "🎧 Coach",
  plan: "🎬 Director plan",
  opener: "🧑‍💼 Client opener",
  coachIntro: "🎧 Coach",
  outcomeEngine: "⚙️ Outcome engine",
  momentsAnalyst: "📋 Moments analyst",
  rewriteAgent: "✍️ Rewrite agent",
  reportWriter: "📝 Report writer",
  assemble: "📦 Assemble",
};
