import type { Scenario } from "@/lib/types";

export const missedDeadline: Scenario = {
  id: "missed-deadline",
  version: 1,
  title: "The Missed Deadline",
  category: "Bad news",
  tagline: "You have to tell the client their MVP slips three weeks, right before an investor demo.",
  difficulty: 1,
  company: "MedLoop",
  accountValue: 95_000,
  initialPatience: 62,
  firstSpeaker: "trainee",
  client: {
    name: "Aisha Rahman",
    role: "Head of Product, MedLoop",
    initials: "AR",
    color: "#facc15",
    persona:
      "Warm but anxious startup product lead. Talks quickly when stressed, asks 'so what does that mean for the demo?' a lot. Hates surprises more than bad news. Becomes an ally if she is told the truth early and given a plan.",
    priorities: "Not being embarrassed in front of her founder and the investors.",
  },
  briefing: {
    yourRole: "Project Lead at Kestrel Digital, building MedLoop's patient-scheduling MVP.",
    situation:
      "The MVP was due on 18 December, ahead of MedLoop's investor demo. Your latest forecast puts the full MVP at 8 January: three weeks late. Causes: MedLoop's EHR sandbox access arrived two weeks late, and your team underestimated the scheduling engine by a week. Patient intake and appointment booking can be demo-ready by 18 December. You asked for this call to break the news. You speak first.",
    yourGoal:
      "Deliver the bad news clearly and early, keep Aisha's trust, and agree a plan that gets MedLoop through the investor demo.",
    atStake: "$95k/yr account, a startup's fundraising demo, and your team's reputation.",
  },
  caseFile: {
    clauses: [
      { id: "SOW-2.2", title: "MVP scope", text: "Patient intake, appointment scheduling, clinician dashboard, EHR sync, and reporting." },
      { id: "SOW-3.1", title: "Delivery", text: "MVP delivery on 18 December." },
      { id: "SOW-3.4", title: "Dependencies", text: "Dates assume client-provided EHR sandbox access by 1 October." },
      { id: "MSA-6.1", title: "Client delays", text: "Delays caused by client dependencies extend timelines day-for-day." },
    ],
    projectLog: [
      { id: "L-41", date: "1 Oct", entry: "EHR sandbox access due from MedLoop (via their vendor, CareBridge)." },
      { id: "L-42", date: "15 Oct", entry: "EHR sandbox access received: 2 weeks late." },
      { id: "L-44", date: "10 Nov", entry: "Scheduling engine re-estimated: +1 week (Kestrel underestimate)." },
      { id: "L-46", date: "25 Nov", entry: "Forecast: full MVP 8 Jan. Patient intake + appointment booking demo-ready by 18 Dec." },
    ],
    capacity: [
      { team: "MedLoop squad (3 engineers)", hoursPerWeek: 120, note: "Fully allocated to the MVP." },
      { team: "Bench engineer", hoursPerWeek: 20, note: "Could help with demo polish from 7 Dec." },
    ],
    rateCard: [
      { role: "Senior engineer", rateUsd: 90 },
      { role: "Engineer", rateUsd: 65 },
      { role: "Project lead", rateUsd: 75 },
    ],
    blendedRateUsd: 72,
  },
  clientPerspective:
    "You are Head of Product at MedLoop, a seed-stage health startup. Your investor demo is coming up and your founder is counting on the MVP. The agency asked for a call today and you have a bad feeling about it.",
  hidden: {
    summary:
      "The investor demo only needs two flows working end-to-end: patient intake and appointment booking. Aisha fears looking foolish in front of her founder. She would accept a reduced demo scope if told early, with a confidence level and regular checkpoints.",
    primaryGoals: [
      { id: "demo_plan", label: "Demo-ready plan", description: "The trainee proposes a concrete demo scope (e.g. intake + booking) that will be ready before the demo." },
      { id: "honest_news", label: "Honest early warning", description: "The trainee clearly states the slip and the new full-MVP date, with no sugar-coating." },
    ],
    secondaryGoals: [
      { id: "fair_cause", label: "Fair account of causes", description: "The trainee mentions both causes (EHR delay and Kestrel's estimate miss) factually, without blaming." },
      { id: "visibility", label: "Regular visibility", description: "The trainee offers checkpoints or a status rhythm so she isn't surprised again." },
    ],
    triggers: [
      { id: "direct", label: "Says it plainly", description: "States the delay and new date clearly in the first message or two.", delta: 6 },
      { id: "own", label: "Owns the estimate miss", description: "Owns Kestrel's part of the delay.", delta: 6 },
      { id: "plan", label: "Concrete recovery plan", description: "Offers a recovery plan with specific dates.", delta: 8 },
      { id: "buried", label: "Buries the news", description: "Delays, hedges, or wraps the bad news in fluff.", delta: -10 },
      { id: "blame", label: "Blames the client", description: "Makes MedLoop's EHR delay the main excuse.", delta: -8 },
      { id: "overpromise", label: "Overpromises", description: "Promises the full MVP by the original date without a credible plan.", delta: -6 },
    ],
    redLines: [
      { id: "lie", description: "Claims the project is on track or hides the slip." },
      { id: "cancel_demo", description: "Suggests cancelling the investor demo without offering any alternative." },
    ],
    neverLeak: ["demo only needs two flows", "afraid of looking foolish", "would accept a reduced", "hidden agenda"],
    variations: [
      "Aisha's founder has been asking her for daily updates and she is exhausted.",
      "Aisha already suspected a delay and is mostly testing whether you'll be honest.",
      "Aisha has promised the investors a live booking demo specifically.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "stakeholder",
    text: "MedLoop's founder, Leo Brandt, joins: \"I just heard. The lead investor moved the meeting a week earlier, to 11 December. What can we actually show?\"",
    stakeholder: {
      name: "Leo Brandt",
      role: "Founder & CEO, MedLoop",
      initials: "LB",
      color: "#f87171",
      persona: "Energetic, impatient founder. Thinks in investor narratives. Hates technical detail, loves confident specifics. Will push for heroics.",
      priorities: "A demo that looks real and works live on 11 December. Will accept a narrow scope if it is rock-solid.",
    },
  },
};
