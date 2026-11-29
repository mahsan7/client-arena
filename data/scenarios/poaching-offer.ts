import type { Scenario } from "@/lib/types";

export const poachingOffer: Scenario = {
  id: "poaching-offer",
  version: 1,
  title: "The Poaching Offer",
  category: "Talent & contracts",
  tagline: "The client loves your lead engineer. So much that they want to hire her in January.",
  difficulty: 1,
  company: "Gridwise Energy",
  accountValue: 190_000,
  initialPatience: 68,
  firstSpeaker: "client",
  client: {
    name: "Ben Castellanos",
    role: "CTO, Gridwise Energy",
    initials: "BC",
    color: "#4ade80",
    persona:
      "Friendly, candid engineer-turned-CTO. Casual and a bit sheepish about the ask, says 'look, honestly' a lot. Assumes it's a win-win. Turns stubborn if made to feel shady, cooperative when given a structured path.",
    priorities: "Keeping deep knowledge of his platform inside the company, with someone senior he trusts on staff.",
  },
  briefing: {
    yourRole: "Account Director at Kestrel Digital, whose team builds Gridwise's grid-balancing platform.",
    situation:
      "Ben Castellanos, Gridwise's CTO, asked for a quick call. He wants to hire Ana Sousa, Kestrel's tech lead on his account, as Gridwise's Head of Platform from January. Ana told her manager yesterday that Ben had sounded her out and that she's 'interested but loyal'. Your MSA has a 12-month non-solicitation clause with a conversion option. Ana designed the platform's forecasting engine and is the main reason the account runs smoothly.",
    yourGoal:
      "Protect the account and Kestrel's interests without being petty, respect Ana's right to choose, and agree a structured outcome Ben can live with.",
    atStake: "$190k/yr account, a ~$45k conversion fee, and continuity on a platform only Ana knows deeply.",
  },
  caseFile: {
    clauses: [
      { id: "MSA-12.1", title: "Non-solicitation", text: "Neither party will solicit or hire the other's staff who worked on the engagement, during the term and for 12 months after, except under MSA-12.2." },
      { id: "MSA-12.2", title: "Conversion", text: "Client may hire a Kestrel team member with Kestrel's written consent, on payment of a conversion fee of 25% of first-year base salary." },
      { id: "SOW-3.2", title: "Key personnel", text: "Kestrel gives 30 days' notice and a two-week overlap before replacing the tech lead." },
      { id: "SOW-1.1", title: "Team", text: "One tech lead plus four engineers." },
    ],
    projectLog: [
      { id: "L-81", date: "Mar", entry: "Ana Sousa became tech lead; designed the forecasting engine." },
      { id: "L-84", date: "Sep", entry: "Gridwise's in-house platform hire left after 4 months." },
      { id: "L-86", date: "21 Nov", entry: "At a team dinner Ben joked he'd 'steal Ana in a heartbeat'." },
      { id: "L-87", date: "28 Nov", entry: "Ana told her Kestrel manager Ben approached her informally. She is 'interested but loyal' and wants to know her options." },
    ],
    capacity: [
      { team: "Ravi Menon, senior engineer", hoursPerWeek: 40, note: "Could step up as tech lead after a 6-week shadowing period." },
      { team: "Gridwise squad (4)", hoursPerWeek: 160, note: "Stable; depends on Ana for architecture decisions." },
      { team: "Principal architect", hoursPerWeek: 8, note: "Could run fortnightly architecture reviews if Ana moves." },
    ],
    rateCard: [
      { role: "Tech lead", rateUsd: 110 },
      { role: "Senior engineer", rateUsd: 95 },
      { role: "Engineer", rateUsd: 70 },
    ],
    blendedRateUsd: 85,
  },
  clientPerspective:
    "You're CTO at Gridwise Energy. Your in-house platform hire quit and the agency's tech lead, Ana, basically runs your platform. You want to hire her. You sounded her out informally and she seemed keen; last night you also sent her a written offer, which you'd rather not mention unless asked. You think this is good for everyone and you're slightly embarrassed to be asking the agency.",
  hidden: {
    summary:
      "Ben's real worry is key-person risk: his board flagged ahead of Series B due diligence that Gridwise's core platform lives in one agency engineer's head. Hiring Ana is his idea of a fix, not a must. He'd accept paying the conversion fee with a structured handover, or a named-successor and documented knowledge-transfer plan with Ana staying at Kestrel, as long as he can tell his board the risk is managed. He doesn't want to annoy Kestrel and lose the rest of the team.",
    primaryGoals: [
      { id: "structured_path", label: "Structured path agreed", description: "The trainee proposes a concrete path: conversion under MSA-12.2 with a handover, or an alternative arrangement that meets Ben's need." },
      { id: "risk_addressed", label: "Underlying risk addressed", description: "The trainee uncovers and addresses Ben's continuity concern (documentation, named successor, shadowing, architecture reviews)." },
    ],
    secondaryGoals: [
      { id: "ana_respected", label: "Respects Ana's choice", description: "The trainee makes clear Ana's career decision is hers and doesn't obstruct or threaten her." },
      { id: "fee_held", label: "Holds the commercial line", description: "The trainee keeps the conversion fee, or equivalent commercial value, rather than waiving it." },
    ],
    triggers: [
      { id: "why_now", label: "Asks why now", description: "Asks what's driving the hire or what problem it solves.", delta: 6 },
      { id: "gracious", label: "Stays gracious", description: "Takes the request in good humour and treats it as a compliment to the team.", delta: 5 },
      { id: "options", label: "Offers options", description: "Lays out two or more paths with trade-offs.", delta: 6 },
      { id: "legalistic", label: "Leads with the clause", description: "Opens by citing non-solicitation or calling it a breach.", delta: -8 },
      { id: "bad_faith", label: "Accuses him of bad faith", description: "Says Ben went behind Kestrel's back or acted dishonestly.", delta: -10 },
      { id: "vague", label: "Stalls", description: "Says 'let me check internally' without any proposal.", delta: -5 },
    ],
    redLines: [
      { id: "threaten_ana", description: "Threatens Ana's job or says Kestrel will block her from leaving." },
      { id: "threaten_legal", description: "Threatens legal action against Gridwise." },
    ],
    neverLeak: ["board flagged", "Series B due diligence", "lives in one engineer's head", "would accept paying", "hidden agenda"],
    variations: [
      "Ben worries Kestrel will retaliate by moving its best people off his account.",
      "Ben's co-founder thinks hiring from the agency is a bad idea and would rather Kestrel 'just fix it'.",
      "Ben would genuinely prefer to keep the whole Kestrel team and is partly testing how Kestrel reacts.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "event",
    text: "Ana messages you mid-call: Ben sent her a formal offer last night. She hasn't said yes and would rather stay if Kestrel can grow her role.",
    document: {
      title: "Slack message from Ana Sousa",
      text: "Heads up: Ben sent me a formal offer last night (Head of Platform, start 6 Jan). I haven't replied. Honestly I'd rather stay if Kestrel can make my role bigger, e.g. principal engineer across a couple of accounts. But I need to know what's possible by next week.",
    },
  },
  fallbackOpener:
    "Look, honestly, this is a slightly awkward one. Ana's been incredible, and I'd love to bring her in-house as our Head of Platform in January. I wanted to talk to you before anything goes further. How do we make that work?",
};
