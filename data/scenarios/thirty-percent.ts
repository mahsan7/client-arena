import type { Scenario } from "@/lib/types";

export const thirtyPercent: Scenario = {
  id: "thirty-percent",
  version: 1,
  title: "The 30% Haircut",
  category: "Renewal discount",
  tagline: "Procurement wants 30% off the renewal, waving a cheaper competitor quote.",
  difficulty: 2,
  company: "Freightline",
  accountValue: 320_000,
  initialPatience: 50,
  firstSpeaker: "client",
  client: {
    name: "Helen Voss",
    role: "Head of Procurement, Freightline",
    initials: "HV",
    color: "#34d399",
    persona:
      "Calm, experienced negotiator. Polite, unhurried, uses silence and anchoring. Never shows her hand. Respects vendors who know their value and trade rather than cave; loses respect for anyone who folds instantly or gets defensive.",
    priorities: "Hitting the budget number finance gave her while not putting operations at risk.",
  },
  briefing: {
    yourRole: "Account Manager at Kestrel Digital, which builds and maintains Freightline's route-optimization platform.",
    situation:
      "Freightline's contract renews on 1 January at $320k/yr (maintenance plus two feature squads). Helen Voss, Head of Procurement, has opened renewal talks by asking for a 30% reduction, citing a cheaper competitor. Freightline's last quarterly review credited your dispatch module with an 11% fuel saving.",
    yourGoal:
      "Renew the account while protecting margin. Uncover what she actually needs, use the value you've delivered, and trade rather than give discounts away.",
    atStake: "$320k/yr renewal and up to $96k/yr in margin.",
  },
  caseFile: {
    clauses: [
      { id: "MSA-3.1", title: "Term", text: "Agreement renews on 1 January for 12 months unless either party gives 60 days' notice." },
      { id: "MSA-3.4", title: "Multi-year pricing", text: "A 24-month term qualifies for a rate reduction of up to 10%." },
      { id: "SOW-1.2", title: "Scope", text: "Platform maintenance (40h/wk) plus two feature squads (Squad A and Squad B)." },
      { id: "MSA-11.2", title: "Transition", text: "Exit requires a 90-day assisted handover; transition costs are borne by the client." },
      { id: "SOW-7.1", title: "Rates", text: "Rate card is fixed for the duration of each term." },
    ],
    projectLog: [
      { id: "L-31", date: "18 Sep", entry: "QBR: Freightline reported an 11% fuel-cost reduction (about $1.2M/yr) attributed to the dispatch module." },
      { id: "L-33", date: "21 Oct", entry: "Freightline announced company-wide cost reductions for next year." },
      { id: "L-34", date: "4 Nov", entry: "Squad B's roadmap for next year is mostly 'nice-to-have' reporting features." },
      { id: "L-35", date: "20 Nov", entry: "Helen requested renewal pricing and mentioned 'market alternatives'." },
    ],
    capacity: [
      { team: "Squad A (dispatch & routing)", hoursPerWeek: 160, note: "Business-critical roadmap." },
      { team: "Squad B (reporting)", hoursPerWeek: 120, note: "Could be scaled down or made part-time." },
      { team: "Maintenance", hoursPerWeek: 40, note: "Required for platform stability." },
    ],
    rateCard: [
      { role: "Senior engineer", rateUsd: 95 },
      { role: "Engineer", rateUsd: 70 },
      { role: "Account manager", rateUsd: 80 },
    ],
    blendedRateUsd: 80,
  },
  clientPerspective:
    "You are Head of Procurement at Freightline. Finance told you to cut vendor spend. You have a quote from a competitor called Routewise and you opened by asking Kestrel for 30% off to anchor high. You are polite and patient, and you never reveal your real target.",
  hidden: {
    summary:
      "Finance cut Helen's budget by 15%, not 30%. The Routewise quote is real but covers a smaller scope, and switching would take about six months and cost roughly $400k. She would accept about 10% off for a 24-month term, or a 15% saving through reduced scope.",
    primaryGoals: [
      { id: "hit_15", label: "Path to ~15% savings", description: "The trainee offers a path to roughly 15% annual savings (scope change, multi-year rate, or both) rather than a straight 30% cut." },
      { id: "defensible", label: "Defensible internally", description: "The trainee gives value or ROI evidence (e.g. the $1.2M fuel saving) Helen can use with her CFO." },
    ],
    secondaryGoals: [
      { id: "long_term", label: "Longer commitment", description: "The trainee proposes a 24-month term in exchange for better pricing." },
      { id: "respected", label: "Feels respected", description: "The trainee engages seriously with her position and doesn't call her bluff aggressively." },
    ],
    triggers: [
      { id: "value", label: "Quantifies value", description: "Uses concrete value delivered (fuel savings, QBR results) to justify price.", delta: 6 },
      { id: "trade", label: "Trades, doesn't cave", description: "Offers something in exchange for price: term, scope, volume, payment terms.", delta: 8 },
      { id: "discovery", label: "Uncovers the real constraint", description: "Asks what's behind the number or what budget she needs to hit.", delta: 6 },
      { id: "cave", label: "Caves instantly", description: "Concedes a large discount (20%+) without asking for anything in return.", delta: -4 },
      { id: "bluff_call", label: "Calls her bluff", description: "Accuses her of bluffing or dismisses the competitor quote rudely.", delta: -12 },
      { id: "defensive", label: "Gets defensive", description: "Argues, sulks, or lectures about how hard the team works.", delta: -6 },
    ],
    redLines: [
      { id: "take_it_or_leave", description: "Says 'take it or leave it' or refuses any price discussion at all." },
      { id: "insult", description: "Disparages her, her company, or her intelligence." },
    ],
    neverLeak: ["budget was cut by 15", "real target is 15", "switching would cost", "would accept 10", "hidden agenda"],
    variations: [
      "Helen's CFO has pre-approved a 24-month deal if the savings are real.",
      "Helen personally likes the Kestrel team but has to show she pushed hard.",
      "Helen's operations director has warned her that switching vendors mid-year is risky.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "event",
    text: "Helen shares the competitor quote: Routewise offers $224k/yr.",
    document: {
      title: "Routewise proposal (shared by Helen)",
      text: "$224,000/yr. Scope: platform maintenance + one feature squad. Onboarding: 6 months. Dispatch module migration not included.",
    },
  },
  fallbackOpener:
    "Thanks for making time. I'll be direct: we're reviewing all vendors for next year, and we have a credible alternative. To renew, we need the price down by 30%. How do you want to approach that?",
};
