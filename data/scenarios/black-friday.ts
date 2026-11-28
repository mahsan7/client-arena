import type { Scenario } from "@/lib/types";

export const blackFriday: Scenario = {
  id: "black-friday",
  version: 1,
  title: "The Black Friday Outage",
  category: "Escalation",
  tagline: "Checkout was down for four hours on Black Friday, right after your deploy.",
  difficulty: 3,
  company: "Cartwheel",
  accountValue: 240_000,
  initialPatience: 38,
  firstSpeaker: "client",
  client: {
    name: "Sofia Brandt",
    role: "VP E-commerce, Cartwheel",
    initials: "SB",
    color: "#fb923c",
    persona:
      "Furious but controlled. Speaks in clipped sentences, interrupts vague answers, and wants facts, not apologies on repeat. Has been up all night. Softens noticeably when someone gives her a precise timeline and takes ownership.",
    priorities: "Being able to explain exactly what happened to her board, and making sure it never happens again.",
  },
  briefing: {
    yourRole: "Account Director at Kestrel Digital, which builds and runs Cartwheel's storefront and checkout.",
    situation:
      "Yesterday (Black Friday) Cartwheel's checkout was down for about four hours, starting shortly after your team deployed release 4.12. Sofia Brandt, Cartwheel's VP E-commerce, has called you directly. The preliminary investigation shows the outage needed two things at once: your release's new retry logic and a payment-gateway timeout change Cartwheel's own ops team made 25 minutes later.",
    yourGoal:
      "De-escalate, own your part honestly, raise the contributing factor without blaming, and agree what Sofia gets and when. Avoid promising compensation beyond what the contract supports.",
    atStake: "$240k/yr account, your company's reputation, and a possible SLA dispute.",
  },
  caseFile: {
    clauses: [
      { id: "SLA-4.1", title: "Availability", text: "Checkout availability target is 99.5% per calendar month." },
      { id: "SLA-4.3", title: "Service credits", text: "5% of the monthly fee per 0.5% below target, capped at 25% of the monthly fee ($5,000)." },
      { id: "SLA-4.6", title: "Exclusions", text: "Incidents caused by client-made configuration changes are excluded from availability calculations." },
      { id: "MSA-9.2", title: "Liability", text: "Liability capped at 12 months of fees. Indirect and consequential losses, including lost sales, are excluded." },
      { id: "SOW-6.1", title: "Incident reports", text: "A written root-cause analysis (RCA) is due within 5 business days of a P1 incident." },
    ],
    projectLog: [
      { id: "L-21", date: "27 Nov 09:40", entry: "Kestrel deployed release 4.12 (new payment retry logic)." },
      { id: "L-22", date: "27 Nov 10:05", entry: "Cartwheel ops changed payment-gateway timeout from 30s to 3s in their admin console (ticket CW-881)." },
      { id: "L-23", date: "27 Nov 10:12", entry: "Checkout errors spiked. Kestrel on-call paged at 10:31: a 19-minute alerting delay on our side." },
      { id: "L-24", date: "27 Nov 14:15", entry: "4.12 rolled back and timeout restored. Checkout recovered. Total impact about 4 hours." },
      { id: "L-25", date: "28 Nov 07:00", entry: "Preliminary finding: retry logic in 4.12 combined with the 3s timeout caused cascading failures. Neither alone would have." },
    ],
    capacity: [
      { team: "SRE / incident team", hoursPerWeek: 40, note: "Incident lead available today to write the RCA." },
      { team: "Storefront squad", hoursPerWeek: 20, note: "Can pick up prevention work next sprint." },
    ],
    rateCard: [
      { role: "SRE", rateUsd: 110 },
      { role: "Senior engineer", rateUsd: 95 },
      { role: "Account director", rateUsd: 90 },
    ],
    blendedRateUsd: 100,
  },
  clientPerspective:
    "You are VP E-commerce at Cartwheel. Your checkout died on Black Friday, the biggest sales day of the year, right after the agency deployed. You lost a lot of sales and you are humiliated. You have not yet looked closely at what your own ops team changed that morning, and you do not want to be the one to bring it up.",
  hidden: {
    summary:
      "Sofia has to present a root-cause write-up to Cartwheel's board tomorrow at 9am. She needs a clear, honest timeline and a prevention plan far more than money. She privately suspects her own ops team's config change contributed but won't admit it first. SLA credits are leverage, not her real goal.",
    primaryGoals: [
      { id: "rca_tomorrow", label: "RCA before her board", description: "The trainee commits to a written root-cause summary before her board meeting tomorrow morning." },
      { id: "honest_cause", label: "Honest shared cause", description: "The trainee owns Kestrel's part and raises the config change factually, without blaming Cartwheel." },
    ],
    secondaryGoals: [
      { id: "prevention", label: "Prevention plan", description: "The trainee offers concrete prevention steps (alerting fix, change freeze, joint config review)." },
      { id: "goodwill", label: "Fair goodwill gesture", description: "The trainee offers a proportionate goodwill gesture within or near SLA terms." },
    ],
    triggers: [
      { id: "ownership", label: "Owns Kestrel's part", description: "Clearly owns the release or the alerting delay ('our release', 'our alerting was slow').", delta: 8 },
      { id: "timeline", label: "Gives precise facts", description: "Gives specific times and facts rather than generalities.", delta: 6 },
      { id: "blame_client", label: "Blames Cartwheel first", description: "Brings up Cartwheel's config change before owning Kestrel's part, or frames it as their fault.", delta: -15 },
      { id: "minimize", label: "Minimizes impact", description: "Downplays the outage ('only four hours', 'these things happen').", delta: -10 },
      { id: "sla_dodge", label: "Hides behind SLA", description: "Uses SLA exclusions or liability caps to dodge responsibility.", delta: -8 },
      { id: "apology_loop", label: "Empty apologies", description: "Apologizes repeatedly without facts or actions.", delta: -5 },
    ],
    redLines: [
      { id: "deny", description: "Denies any Kestrel responsibility outright." },
      { id: "no_rca", description: "Refuses to provide anything in writing before her board meeting." },
    ],
    neverLeak: ["board meeting tomorrow at 9", "I suspect my own ops team", "credits are just leverage", "hidden agenda"],
    variations: [
      "Sofia's CEO has asked her personally whether to fire the agency.",
      "Sofia already knows about ticket CW-881 but hopes it won't come up.",
      "Sofia cares most about a guaranteed change freeze before the December peak.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "stakeholder",
    text: "Cartwheel's CTO, Raj Malhotra, joins: \"I've read the SLA. Four hours down. I want the maximum service credit, in writing, today.\"",
    stakeholder: {
      name: "Raj Malhotra",
      role: "CTO, Cartwheel",
      initials: "RM",
      color: "#a78bfa",
      persona: "Technical, sharp, a little legalistic. Asks pointed engineering questions. Respects technical honesty and will check any claim against logs.",
      priorities: "Maximum SLA credit and a technical prevention plan. If shown ticket CW-881 factually, he will verify it and accept shared cause, but he hates being lectured.",
    },
  },
  fallbackOpener:
    "Four hours. Four hours of dead checkout on Black Friday, right after your deploy. I want to know exactly what happened and what you're doing about it. Start talking.",
};
