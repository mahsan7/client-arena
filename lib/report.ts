import { OUTCOME_LABEL, explainMoney } from "@/lib/engine/outcome";
import type { SessionState } from "@/lib/session/reducer";
import { RUBRIC_LABELS, RUBRIC_SKILLS, type Scenario } from "@/lib/types";
import { commitmentCostLabel } from "@/lib/utils";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const OUTCOME = { saved: ["Saved", "#059669"], at_risk: ["At risk", "#d97706"], lost: ["Lost", "#e11d48"] } as const;

/** A standalone, printable HTML report card a manager can file or forward. */
export function reportCardHtml(scenario: Scenario, state: SessionState): string {
  const d = state.debrief!;
  const [label, color] = OUTCOME[d.outcome];
  const calc = explainMoney(scenario, state, d);
  const skills = RUBRIC_SKILLS.map(
    (k) => `<tr><td>${RUBRIC_LABELS[k]}</td><td><div class="bar"><span style="width:${(d.skillAverages[k] / 4) * 100}%"></span></div></td><td>${d.skillAverages[k].toFixed(1)}/4</td></tr>`,
  ).join("");
  const transcript = state.transcript
    .map((l) => `<p><b>${esc(l.speaker === "trainee" ? "You" : l.speaker === "system" ? "Event" : (l.name ?? scenario.client.name))}:</b> ${esc(l.text)}</p>`)
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Report card · ${esc(scenario.title)}</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:820px;margin:32px auto;padding:0 20px;color:#111827;line-height:1.5}
h1{margin:0;font-size:24px}h2{font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;margin-top:28px;border-bottom:1px solid #e5e7eb;padding-bottom:4px}
.pill{display:inline-block;padding:2px 10px;border-radius:999px;color:white;background:${color};font-weight:600;font-size:13px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:16px}.m{border:1px solid #e5e7eb;border-radius:10px;padding:10px}.m b{display:block;font-size:20px}
table{width:100%;border-collapse:collapse}td{padding:4px 6px;font-size:14px}.bar{background:#f3f4f6;border-radius:6px;height:8px;width:100%}.bar span{display:block;height:8px;border-radius:6px;background:#f97316}
.q{border-left:3px solid #e5e7eb;padding-left:10px;color:#374151}.pro{border-left:3px solid #10b981;padding-left:10px}
.small{color:#6b7280;font-size:12px}
</style></head><body>
<div class="small">ClientArena · Difficult Client Dojo · Report card</div>
<h1>${esc(scenario.title)} <span class="pill">${label}</span></h1>
<div class="small">${esc(scenario.company)} · ${new Date(state.startedAt).toLocaleString()} · ${state.mode} · ${state.turn} turns · session ${esc(state.sessionId)}</div>
<p style="font-size:18px;margin-top:14px"><b>${esc(d.headline)}</b></p>
<p>${esc(d.summary)}</p>
<div class="grid">
<div class="m">Account retained<b>${money(d.retainedUsd)}</b></div>
<div class="m">Margin leaked<b>${money(d.leakedUsd)}</b></div>
<div class="m">Overall score<b>${d.overallScore}/100</b></div>
<div class="m">Final patience<b>${state.patience}/100</b></div>
</div>
<h2>How Retained and Margin leaked are calculated</h2>
<p><b>Retained:</b> ${esc(calc.retained.formula)}<br><span class="small">Why ${OUTCOME_LABEL[d.outcome]}: ${esc(calc.retained.reason)}</span></p>
<p class="small">${esc(calc.retained.rule)}</p>
<p><b>Margin leaked:</b> ${esc(calc.leaked.formula)}</p>
${calc.leaked.items.length ? `<ul>${calc.leaked.items.map((c) => `<li>${money(c.costUsd)} ${esc(c.text)} <span class="small">(${esc(c.note)})</span></li>`).join("")}</ul>` : ""}
<ul class="small">${calc.leaked.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
<p class="small">${esc(calc.leaked.note)}</p>
<h2>Skills</h2><table>${skills}</table>
<h2>Strengths</h2><ul>${d.strengths.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
<h2>To improve</h2><ul>${d.improvements.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
${d.worst ? `<h2>Weakest reply (turn ${d.worst.turn})</h2><p class="q">${esc(d.worst.text)}</p><p class="small">${esc(d.worst.why)}</p><p class="pro"><b>How a pro would say it:</b> ${esc(d.worst.proRewrite)}</p>` : ""}
${d.best ? `<h2>Best reply (turn ${d.best.turn})</h2><p class="q">${esc(d.best.text)}</p><p class="small">${esc(d.best.why)}</p>` : ""}
<h2>Key moments</h2><ul>${d.keyMoments.map((m) => `<li><b>Turn ${m.turn}: ${esc(m.title)}</b> (${m.impact}). ${esc(m.detail)}</li>`).join("")}</ul>
<h2>The client's hidden agenda</h2><p>${esc(d.hiddenAgenda.summary)}</p>
<ul>${d.hiddenAgenda.goals.map((g) => `<li>${g.met ? "✓" : "✗"} ${esc(g.label)}</li>`).join("")}</ul>
<h2>Commitments made</h2><ul>${state.commitments.map((c) => `<li>${esc(c.text)}: ${commitmentCostLabel(c)} <span class="small">${esc(c.note)}</span></li>`).join("") || "<li>None</li>"}</ul>
<h2>Manager note</h2><p>${esc(d.managerNote)}</p>
<h2>Transcript</h2>${transcript}
</body></html>`;
}
