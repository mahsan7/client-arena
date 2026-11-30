"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import type { SessionState } from "@/lib/session/reducer";
import type { Scenario } from "@/lib/types";
import { cn, tint } from "@/lib/utils";

const MOOD_EMOJI: Record<string, string> = { cooperative: "🙂", guarded: "😐", angry: "😠", "ready to walk": "🥶" };
const MAX_CHARS = 800;

export type LiveControls = {
  onSend: (text: string, assisted: boolean) => void;
  onDraft: () => void;
  busy: boolean;
  drafting: boolean;
  canType: boolean;
  placeholder?: string;
};

function statusLine(state: SessionState, scenario: Scenario): string | null {
  const a = state.activeNodes;
  if (!a.length) return null;
  const names: string[] = [];
  if (a.includes("observer")) names.push("Observer is scoring your reply");
  if (a.includes("director")) names.push("Director is planning the next beat");
  if (a.includes("patienceEngine")) names.push("Patience engine is updating");
  if (a.includes("referee")) names.push("Referee is checking the reply");
  if (a.includes("coach")) names.push("Coach is preparing a tip");
  if (a.includes("trainee")) names.push("Trainee Bot is typing");
  if (a.includes("plan")) names.push("Director is planning the session");
  if (a.some((n) => ["momentsAnalyst", "rewriteAgent", "reportWriter", "outcomeEngine"].includes(n))) names.push("Debrief Analyst is writing your report");
  if (!names.length && (a.includes("client") || a.includes("stakeholder"))) return null;
  return names.join(" · ") || `${scenario.client.name} is thinking`;
}

export function ChatPane({ scenario, state, live }: { scenario: Scenario; state: SessionState; live?: LiveControls }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [fromDraft, setFromDraft] = useState(false);
  const [lastDraft, setLastDraft] = useState<string | undefined>(undefined);

  if (state.coachDraft !== lastDraft) {
    setLastDraft(state.coachDraft);
    if (state.coachDraft) {
      setText(state.coachDraft);
      setFromDraft(true);
    }
  }

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [state.transcript.length, state.activeNodes.length]);

  const typing = state.activeNodes.includes("client") || state.activeNodes.includes("stakeholder") || state.activeNodes.includes("opener");
  const typingPersona = state.activeNodes.includes("stakeholder") && scenario.twist.stakeholder ? scenario.twist.stakeholder : scenario.client;
  const status = statusLine(state, scenario);

  const send = () => {
    const t = text.trim();
    if (!t || !live || live.busy || !live.canType) return;
    live.onSend(t.slice(0, MAX_CHARS), fromDraft);
    setText("");
    setFromDraft(false);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5">
        {state.transcript.length === 0 && !typing && (
          <div className="mx-auto max-w-md rounded-xl border border-dashed border-ink-700 p-5 text-center text-sm text-ink-300">
            {scenario.firstSpeaker === "trainee" ? "You asked for this call. Open the conversation: say what's happening." : "Waiting for the client to open the call…"}
          </div>
        )}
        {state.transcript.map((l, i) => {
          if (l.speaker === "system") {
            return (
              <div key={i} className="animate-fade-in mx-auto max-w-xl rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-center text-sm text-amber-100">
                <span className="mr-1">⚡</span>
                {l.text}
              </div>
            );
          }
          if (l.speaker === "trainee") {
            return (
              <div key={i} className="animate-fade-in flex justify-end">
                <div className="max-w-[80%]">
                  <div className="mb-1 text-right text-[11px] text-ink-400">
                    You · turn {l.turn}
                    {l.assisted && <span className="ml-1 text-yellow-300">· coach-drafted</span>}
                  </div>
                  <div className="rounded-2xl rounded-tr-sm bg-sky-600/90 px-4 py-2.5 text-sm text-white shadow-lg">{l.text}</div>
                </div>
              </div>
            );
          }
          const persona = l.speaker === "stakeholder" && scenario.twist.stakeholder ? scenario.twist.stakeholder : scenario.client;
          return (
            <div key={i} className="animate-fade-in flex items-start gap-2.5">
              <Avatar initials={persona.initials} color={persona.color} size={32} />
              <div className="max-w-[80%]">
                <div className="mb-1 text-[11px] text-ink-400">
                  <span className="tint-text font-medium" style={tint(persona.color)}>
                    {persona.name}
                  </span>{" "}
                  · {persona.role}
                  {l.mood && <span className="ml-1">{MOOD_EMOJI[l.mood]}</span>}
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-ink-700 bg-ink-800 px-4 py-2.5 text-sm text-ink-100">{l.text}</div>
              </div>
            </div>
          );
        })}
        {typing && (
          <div className="flex items-center gap-2.5">
            <Avatar initials={typingPersona.initials} color={typingPersona.color} size={32} ring />
            <div className="flex gap-1 rounded-2xl border border-ink-700 bg-ink-800 px-4 py-3">
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-300" style={{ animationDelay: `${d * 120}ms` }} />
              ))}
            </div>
          </div>
        )}
        {status && <div className="text-center text-[11px] text-ink-400">{status}…</div>}
      </div>

      {state.coachTip && state.status !== "ended" && (
        <div className="mx-4 mb-2 flex items-start gap-2 rounded-xl border border-yellow-500/25 bg-yellow-500/5 px-3 py-2 text-xs">
          <span className="text-base leading-none">🎧</span>
          <div className="flex-1">
            <div className="font-medium text-yellow-200">Coach whispers · {state.coachTip.technique}</div>
            <div className="text-yellow-100/90">{state.coachTip.tip}</div>
            <div className="mt-0.5 text-yellow-100/50">{state.coachTip.why}</div>
          </div>
        </div>
      )}

      {live && (
        <div className="border-t border-ink-800 p-3">
          <div className="flex gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              disabled={!live.canType}
              rows={2}
              placeholder={live.placeholder ?? (live.canType ? "Type your reply… (Enter to send, Shift+Enter for a new line)" : "")}
              className="min-h-[52px] flex-1 resize-none rounded-xl border border-ink-700 bg-ink-850 px-3 py-2 text-sm text-ink-100 placeholder:text-ink-400 focus:border-brand-500/60 focus:outline-none disabled:opacity-60"
            />
            <div className="flex flex-col gap-1.5">
              <Button onClick={send} disabled={!text.trim() || live.busy || !live.canType}>
                Send
              </Button>
              <Button data-tour="draft" variant="secondary" size="sm" onClick={live.onDraft} disabled={live.busy || live.drafting || !live.canType} title="The Coach drafts a reply you can edit">
                {live.drafting ? "Drafting…" : "🎧 Draft"}
              </Button>
            </div>
          </div>
          <div className={cn("mt-1 flex justify-between text-[10px] text-ink-400")}>
            <span>Sessions are saved to public history. Don&apos;t enter real client, company or personal information.</span>
            <span>
              {text.length}/{MAX_CHARS}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
