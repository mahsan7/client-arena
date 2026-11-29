import type { Scenario } from "@/lib/types";

export const overdueInvoice: Scenario = {
  id: "overdue-invoice",
  version: 1,
  title: "The 90-Day Invoice",
  category: "Collections",
  tagline: "$84k unpaid, four reminders ignored, and the client wants phase two to start on Monday.",
  difficulty: 2,
  company: "Chalkline",
  accountValue: 260_000,
  initialPatience: 52,
  firstSpeaker: "trainee",
  client: {
    name: "Rafael Domínguez",
    role: "COO & Co-founder, Chalkline",
    initials: "RD",
    color: "#fbbf24",
    persona:
      "Charming, upbeat founder who deflects with enthusiasm. Steers back to the exciting roadmap whenever money comes up and says the payment is 'basically in the post'. Gets prickly if he feels treated like a deadbeat; opens up if someone makes it safe to talk about cash.",
    priorities: "Keeping phase two on track for the January school term without admitting how tight cash is.",
  },
  briefing: {
    yourRole: "Account Director at Kestrel Digital, which built Chalkline's teacher-planning app.",
    situation:
      "Chalkline owes $84,000 across three monthly invoices of $28k each, issued 90, 60 and 30 days ago. Terms are net 30, so $56k is overdue. Finance has sent four reminders with no reply, and Chalkline's CFO left the company this month. Meanwhile Rafael Domínguez, the COO, wants phase two (a $180k parent app) to start Monday so it's ready for January. Your CFO says no new work starts until the account is current, unless you agree a plan. You asked for this call. You speak first.",
    yourGoal:
      "Get a firm, realistic payment plan without damaging the relationship, and decide on what terms phase two can start.",
    atStake: "$84k in receivables, a $180k phase two, and an $80k/yr support retainer.",
  },
  caseFile: {
    clauses: [
      { id: "MSA-5.1", title: "Payment terms", text: "Invoices are payable within 30 days." },
      { id: "MSA-5.3", title: "Late payment", text: "Overdue amounts accrue 1.5% interest per month. Kestrel may suspend work on 14 days' written notice if any invoice is more than 45 days overdue." },
      { id: "MSA-5.4", title: "IP transfer", text: "Ownership of deliverables transfers to the client on payment in full of the related invoices." },
      { id: "SOW-P2", title: "Phase two (draft, unsigned)", text: "Parent app, $180,000 fixed fee, 10 weeks, 30% deposit on signature." },
    ],
    projectLog: [
      { id: "L-91", date: "31 Aug", entry: "August invoice ($28k) issued." },
      { id: "L-93", date: "30 Oct", entry: "First reminder. Rafael replied 'on it!'. No payment." },
      { id: "L-95", date: "18 Nov", entry: "Third and fourth reminders, no reply. Chalkline's CFO announced she was leaving." },
      { id: "L-96", date: "26 Nov", entry: "Rafael: 'Can we kick off phase 2 Monday? Teachers love the app, weekly usage up 3x!'" },
    ],
    capacity: [
      { team: "Phase-two squad (4)", hoursPerWeek: 160, note: "Held from Monday. Will be released to another client if not confirmed by Friday." },
      { team: "Support", hoursPerWeek: 10, note: "Retainer work continuing as normal." },
    ],
    rateCard: [
      { role: "Senior engineer", rateUsd: 95 },
      { role: "Engineer", rateUsd: 70 },
      { role: "Product designer", rateUsd: 80 },
      { role: "Account director", rateUsd: 90 },
    ],
    blendedRateUsd: 82,
  },
  clientPerspective:
    "You're COO and co-founder of Chalkline, an edtech startup. Teachers love the app. You owe the agency a few invoices, which you'll sort out soon. You'd much rather talk about phase two, which needs to start Monday to be ready for January. The agency asked for this call.",
  hidden: {
    summary:
      "Chalkline's $1.5M seed extension slipped six weeks and now closes on 15 January; the CFO quit partly over it. They can't pay $84k this month, but could pay $20k now and the rest within 10 days of the round closing. Rafael is embarrassed and has been dodging finance emails. He'd accept a written payment plan, a smaller phase-two start (e.g. discovery only), or work tied to payments, as long as he isn't humiliated.",
    primaryGoals: [
      { id: "payment_plan", label: "Written payment plan", description: "The trainee agrees a concrete plan with amounts and dates for the outstanding invoices." },
      { id: "phase2_terms", label: "Protected phase-two terms", description: "The trainee only agrees to start phase two on protected terms (deposit, smaller first slice, or start tied to payments), not unconditionally." },
    ],
    secondaryGoals: [
      { id: "real_reason", label: "Uncovers the cash issue", description: "The trainee makes it safe for Rafael to explain why payment is really late." },
      { id: "warm", label: "Keeps it warm", description: "The trainee acknowledges Chalkline's success and frames the plan as protecting the partnership." },
    ],
    triggers: [
      { id: "money_first", label: "Raises money upfront", description: "Brings up the overdue invoices clearly at the start, before discussing phase two.", delta: 6 },
      { id: "safe_question", label: "Makes it safe", description: "Asks a non-judgmental question about what's going on with cash.", delta: 7 },
      { id: "creative", label: "Creative structure", description: "Proposes partial payment now, the rest tied to a date or milestone, or a phased start.", delta: 7 },
      { id: "deadbeat", label: "Treats him like a deadbeat", description: "Accusatory tone, e.g. 'you've ignored us' or 'this is unacceptable'.", delta: -10 },
      { id: "clause_first", label: "Leads with penalties", description: "Opens with interest charges or suspension clauses.", delta: -6 },
      { id: "vague_plan", label: "Accepts vague promises", description: "Accepts 'soon' or 'in the post' without amounts or dates.", delta: -3 },
    ],
    redLines: [
      { id: "shutdown", description: "Threatens to take the live app offline or cut teachers off." },
      { id: "collections", description: "Threatens debt collectors or legal action in this first conversation." },
    ],
    neverLeak: ["round slipped", "closes on 15 January", "CFO quit over", "could pay $20k", "hidden agenda"],
    variations: [
      "Rafael's investors have told him to freeze non-essential vendor spend until the round closes.",
      "Rafael genuinely lost track of the August invoice because the CFO handled all payables.",
      "Rafael has a cheaper agency's quote for phase two in his back pocket in case Kestrel says no.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "stakeholder",
    text: "Chalkline's CEO and co-founder, Hannah Wu, joins: \"Rafael told me this was a kick-off call. What invoices?\"",
    stakeholder: {
      name: "Hannah Wu",
      role: "CEO & Co-founder, Chalkline",
      initials: "HW",
      color: "#fb7185",
      persona: "Direct, principled former teacher. Mortified to hear about unpaid invoices. Wants the plain facts from both sides, fast. Protective of her co-founder in front of outsiders.",
      priorities: "Chalkline's reputation with partners and keeping phase two alive. Will personally commit to a payment schedule if it's realistic, but won't let anyone humiliate Rafael.",
    },
  },
};
