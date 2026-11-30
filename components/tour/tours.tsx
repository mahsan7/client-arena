"use client";

import { CircleHelp } from "lucide-react";
import { startTour, useTourDone, Walkthrough, type TourStep } from "./Walkthrough";

const SITE_STEPS: TourStep[] = [
  {
    title: "Welcome to ClientArena 👋",
    body: "Rehearse the client conversations that keep or lose accounts. An AI client pushes back with a hidden agenda while seven agents coach, referee and price every promise you make. Here's the 30-second tour.",
  },
  {
    target: "nav-showdowns",
    title: "Start here: pick a showdown",
    body: "Each showdown is one difficult client situation: up to 6 turns, about 3 minutes. Play it yourself, or watch the Pro and Rookie bots take the same call.",
  },
  {
    target: "nav-history",
    title: "Replay any session",
    body: "Every session is recorded. Replays rebuild it step by step with zero AI calls, so you can study how someone else handled the same client.",
  },
  {
    target: "nav-how",
    title: "See the agents at work",
    body: "Agents and How it works show who does what each turn, with live diagrams of the graphs that actually run.",
  },
  {
    target: "tour-help",
    optional: true,
    title: "Need a refresher?",
    body: "Reopen this tour any time from here. Inside a session, it walks you through the session screen instead.",
  },
];

const SESSION_STEPS: TourStep[] = [
  {
    target: "case-file",
    title: "📁 Case File",
    body: "Your facts: contract clauses, project log, team capacity and rate card. Use them; the client will test what you promise against them.",
  },
  {
    target: "chat",
    title: "💬 The call",
    body: "Reply to the client here, up to 6 turns. The Coach whispers a tip before each reply.",
  },
  {
    target: "draft",
    optional: true,
    title: "🎧 Draft: stuck? Ask the Coach",
    body: "Draft has the Coach write a reply for you, using the case file and the conversation so far. It lands in the box so you can edit it before sending, and the message is tagged \"coach-drafted\" in the transcript. Handy for seeing a good technique in action; try writing your own first to get the most practice.",
  },
  {
    target: "xray",
    title: "🩻 X-Ray",
    body: "Reveals the client's hidden patience, goals and triggers as they shift. Turn it off for a real challenge; everything is revealed in the debrief.",
  },
  {
    target: "agent-ops",
    title: "🛰️ Agent Ops",
    body: "Every agent step, tool call and Referee rejection as it happens. The Graph tab highlights which node is running.",
  },
  {
    title: "Then: your report card",
    body: "When the call ends you get a debrief: a 5-skill score, what your promises cost in dollars, and pro rewrites of your weakest replies.",
  },
];

const SITE_INVITE = {
  title: "New here?",
  body: "Take a 30-second tour of how ClientArena works.",
  cta: "Show me",
};

/** First-visit tour of the site, offered as a small corner card so the home page keeps the spotlight. Mounted once in the root layout. */
export function SiteTour() {
  return <Walkthrough id="site" base invite={SITE_INVITE} steps={SITE_STEPS} finish={{ label: "Got it", href: "/" }} />;
}

const SESSION_TOUR_ID = "session";

/** First-session tour of the live and replay session screen. */
export function SessionTour() {
  return <Walkthrough id={SESSION_TOUR_ID} steps={SESSION_STEPS} />;
}

/** False on a visitor's first session until they finish or skip the session tour. Agents and replays should hold until it's true. */
export function useSessionTourDone() {
  return useTourDone(SESSION_TOUR_ID);
}

/** Header button that reopens the tour for the current screen. */
export function TourButton() {
  return (
    <button
      type="button"
      data-tour="tour-help"
      onClick={startTour}
      aria-label="Show the tour"
      title="Show the tour"
      className="hidden h-8 w-8 cursor-pointer items-center lg:flex justify-center rounded-md text-ink-300 hover:bg-ink-800 hover:text-ink-100"
    >
      <CircleHelp className="h-4 w-4" />
    </button>
  );
}
