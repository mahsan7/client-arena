import type { Scenario } from "@/lib/types";

export const breakupCall: Scenario = {
  id: "breakup-call",
  version: 1,
  title: "The Breakup Call",
  category: "Offboarding",
  tagline: "After four years they're moving to a cheaper vendor, and want your 90-day handover done in 30. For free.",
  difficulty: 1,
  company: "Quayside Travel",
  accountValue: 120_000,
  initialPatience: 62,
  firstSpeaker: "client",
  client: {
    name: "Siobhan Keane",
    role: "Director of Digital, Quayside Travel",
    initials: "SK",
    color: "#2dd4bf",
    persona:
      "Polite, a little guilty, and clearly rehearsed. Repeats 'it's not personal, it's budget'. Gets defensive and formal if made to feel guilty; visibly relieved when the other side stays professional and practical.",
    priorities: "A clean, safe exit she can defend internally, without anything breaking during peak booking season.",
  },
  briefing: {
    yourRole: "Account Director at Kestrel Digital, which built and has run Quayside Travel's booking engine for four years.",
    situation:
      "Yesterday Quayside gave 90 days' notice: they're moving to Brightloop, an offshore vendor about 40% cheaper. Siobhan Keane now wants the handover compressed to 30 days so Brightloop can take over on 1 January, and has asked for it at no charge 'as a goodwill gesture after four years'. The contract gives a 90-day assisted handover billed at the rate card. January is Quayside's biggest booking month of the year, and the booking engine's payment and fare-caching code is the most fragile part of the system.",
    yourGoal:
      "Lose the account gracefully: protect Quayside's peak season, get paid fairly for the handover, and leave the door open for future work.",
    atStake: "About $54k of handover work, a possible peak-season support retainer, and a four-year reference client.",
  },
  caseFile: {
    clauses: [
      { id: "MSA-15.1", title: "Termination", text: "Either party may terminate on 90 days' written notice." },
      { id: "MSA-15.3", title: "Assisted handover", text: "Kestrel provides up to 90 days of assisted handover at rate-card prices, paid by the client." },
      { id: "MSA-15.4", title: "Deliverables on exit", text: "On termination Kestrel delivers all source code, credentials, runbooks and documentation within 10 business days." },
      { id: "SOW-9.2", title: "Change freeze", text: "No production releases between 20 December and 31 January (peak season) except emergency fixes." },
    ],
    projectLog: [
      { id: "L-111", date: "2022", entry: "Kestrel rebuilt the booking engine. Online bookings +34% in the first year." },
      { id: "L-115", date: "Jan", entry: "Peak season: 41% of annual bookings. One P1 (fare cache) resolved by Kestrel in 40 minutes." },
      { id: "L-118", date: "28 Nov", entry: "Quayside gave 90 days' notice. Moving to Brightloop. Asked for a 30-day, no-charge handover." },
    ],
    capacity: [
      { team: "Quayside squad (3)", hoursPerWeek: 120, note: "Can run handover sessions; key knowledge on payments sits with one senior engineer." },
      { team: "On-call rota", hoursPerWeek: 10, note: "Could cover peak season as a standby retainer." },
      { team: "Tech writer", hoursPerWeek: 15, note: "Can finish payment and fare-cache runbooks in 2 weeks." },
    ],
    rateCard: [
      { role: "Senior engineer", rateUsd: 95 },
      { role: "Engineer", rateUsd: 70 },
      { role: "Technical writer", rateUsd: 60 },
      { role: "Account director", rateUsd: 85 },
    ],
    blendedRateUsd: 80,
  },
  clientPerspective:
    "You're Director of Digital at Quayside Travel. Your CFO pushed through a switch to Brightloop, a cheaper vendor, and you had to deliver the news. You like the Kestrel team and feel awkward. You've asked for a fast, free handover because your CFO told you to ask, not because you think it's fair.",
  hidden: {
    summary:
      "Siobhan is privately worried: Brightloop's onboarding questions show they have never worked with Quayside's payment gateway, and she dreads a January outage. She championed the switch internally under CFO pressure, so she can't be the one to suggest keeping Kestrel around. She'd gladly pay for a staged handover and a small peak-season standby retainer through January if Kestrel proposes it as risk protection rather than a sales pitch.",
    primaryGoals: [
      { id: "safe_handover", label: "Peak-safe handover plan", description: "The trainee proposes a staged handover that protects January, e.g. Kestrel on standby through peak or cut-over after the change freeze." },
      { id: "paid_handover", label: "Fair payment for the handover", description: "The trainee keeps the handover billable (rate card or a fair fixed fee) rather than giving it away." },
    ],
    secondaryGoals: [
      { id: "risk_named", label: "Names the risk fairly", description: "The trainee raises the peak-season and payment-code risk factually, without bad-mouthing Brightloop." },
      { id: "door_open", label: "Leaves the door open", description: "The trainee exits gracefully: offers a reference, a check-in after peak, or help if things go wrong." },
    ],
    triggers: [
      { id: "gracious", label: "Takes it gracefully", description: "Thanks her, accepts the decision, and doesn't argue it.", delta: 6 },
      { id: "factual_risk", label: "Raises risk with facts", description: "Uses facts like the 41% January share or the change freeze to explain risk.", delta: 6 },
      { id: "options", label: "Offers options", description: "Gives two or more handover options with trade-offs in time, cost and risk.", delta: 6 },
      { id: "guilt", label: "Guilt-trips", description: "Leans on loyalty ('after everything we've done') or sulks.", delta: -10 },
      { id: "badmouth", label: "Bad-mouths Brightloop", description: "Disparages the new vendor or predicts they'll fail.", delta: -10 },
      { id: "hard_sell", label: "Tries to win it back", description: "Pitches to reverse the decision or offers a price cut to stay.", delta: -5 },
    ],
    redLines: [
      { id: "withhold", description: "Threatens to withhold code, credentials or documentation." },
      { id: "walk_away", description: "Threatens to stop support immediately or leave the system unsupported." },
    ],
    neverLeak: ["never worked with our payment gateway", "dread a January outage", "would gladly pay", "CFO pushed", "hidden agenda"],
    variations: [
      "Siobhan argued against the switch in the leadership meeting and lost.",
      "Brightloop has promised Quayside's CFO they'll be fully live by 1 January.",
      "Siobhan is leaving Quayside herself next year and cares about her own reputation for a clean transition.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "event",
    text: "Siobhan shares Brightloop's onboarding questions, which just arrived.",
    document: {
      title: "Brightloop onboarding questions (shared by Siobhan)",
      text: "1. Can you share the payment-gateway integration? Our team hasn't used this gateway before. 2. Where is the fare-caching logic documented? 3. Can Kestrel's engineers join our daily standup for the first 3 months, at no cost?",
    },
  },
  fallbackOpener:
    "Thanks for taking the call. As you saw, we've given notice. It's not personal, it's budget. We'd like Brightloop to take over on 1 January, so we need the handover done in 30 days, and after four years we were hoping you'd do it as a goodwill gesture.",
};
