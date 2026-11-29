"use client";

import type { Scenario } from "@/lib/types";
import { usd } from "@/lib/utils";

export function CaseFile({ scenario, documents }: { scenario: Scenario; documents: { title: string; text: string }[] }) {
  const cf = scenario.caseFile;
  return (
    <div className="space-y-4 px-3 py-3 text-xs leading-relaxed">
      <section>
        <h4 className="mb-1 font-semibold text-ink-200">You are</h4>
        <p className="text-ink-300">{scenario.briefing.yourRole}</p>
      </section>
      <section>
        <h4 className="mb-1 font-semibold text-ink-200">The situation</h4>
        <p className="text-ink-300">{scenario.briefing.situation}</p>
      </section>
      <section>
        <h4 className="mb-1 font-semibold text-ink-200">Your goal</h4>
        <p className="text-ink-300">{scenario.briefing.yourGoal}</p>
        <p className="mt-1 text-ink-400">At stake: {scenario.briefing.atStake}</p>
      </section>
      {documents.length > 0 && (
        <section className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2">
          <h4 className="mb-1 font-semibold text-amber-200">New documents</h4>
          {documents.map((d) => (
            <div key={d.title}>
              <div className="font-medium text-amber-100">{d.title}</div>
              <p className="text-amber-100/80">{d.text}</p>
            </div>
          ))}
        </section>
      )}
      <section>
        <h4 className="mb-1 font-semibold text-ink-200">Contract</h4>
        <ul className="space-y-1.5">
          {cf.clauses.map((c) => (
            <li key={c.id}>
              <span className="mr-1 rounded bg-ink-800 px-1 font-mono text-[10px] text-sky-300">{c.id}</span>
              <span className="font-medium text-ink-200">{c.title}.</span> <span className="text-ink-300">{c.text}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h4 className="mb-1 font-semibold text-ink-200">Project log</h4>
        <ul className="space-y-1.5 border-l border-ink-700 pl-2">
          {cf.projectLog.map((e) => (
            <li key={e.id}>
              <span className="mr-1 font-mono text-[10px] text-ink-400">
                {e.id} · {e.date}
              </span>
              <span className="text-ink-300">{e.entry}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h4 className="mb-1 font-semibold text-ink-200">Team capacity</h4>
        <ul className="space-y-1">
          {cf.capacity.map((c) => (
            <li key={c.team} className="text-ink-300">
              <span className="text-ink-200">{c.team}</span>: {c.hoursPerWeek}h/wk spare. {c.note}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h4 className="mb-1 font-semibold text-ink-200">Rate card</h4>
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-ink-300">
          {cf.rateCard.map((r) => (
            <div key={r.role} className="flex justify-between">
              <span>{r.role}</span>
              <span className="font-mono">{usd(r.rateUsd)}/h</span>
            </div>
          ))}
          <div className="col-span-2 mt-1 flex justify-between border-t border-ink-800 pt-1 text-ink-200">
            <span>Blended</span>
            <span className="font-mono">{usd(cf.blendedRateUsd)}/h</span>
          </div>
        </div>
      </section>
    </div>
  );
}
