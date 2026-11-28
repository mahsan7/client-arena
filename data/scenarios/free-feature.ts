import type { Scenario } from "@/lib/types";

export const freeFeature: Scenario = {
  id: "free-feature",
  version: 1,
  title: 'The "Free" Feature',
  category: "Scope creep",
  tagline: "SSO and audit logs, two weeks before launch. \"It was obviously implied.\"",
  difficulty: 2,
  company: "NovaPay",
  accountValue: 180_000,
  initialPatience: 55,
  firstSpeaker: "client",
  client: {
    name: "Priya Raman",
    role: "Product Owner, NovaPay",
    initials: "PR",
    color: "#f472b6",
    persona:
      "Sharp, fast-talking product owner under heavy pressure from above. Polite on the surface but frustrated, uses phrases like 'come on' and 'it's table stakes'. Responds well to people who take her seriously and give concrete options; shuts down when lectured with contract language.",
    priorities: "Getting something credible to show her VP about enterprise readiness without blowing up the launch.",
  },
  briefing: {
    yourRole: "Delivery Manager at Kestrel Digital, the agency building NovaPay's merchant payments dashboard.",
    situation:
      "NovaPay launches on 12 December. Scope was frozen and signed off on 14 November. Priya Raman, NovaPay's product owner, has just messaged asking for SSO (SAML) and audit logs \"before launch\", saying they were obviously implied for a fintech product. Your team is fully booked on the launch.",
    yourGoal:
      "Keep the account healthy and the launch on track without giving away weeks of unbilled work. Find out what she really needs and agree a plan she can take back to her leadership.",
    atStake: "$180k/yr account, a 12 December launch, and your team's margin.",
  },
  caseFile: {
    clauses: [
      { id: "SOW-2.1", title: "Scope", text: "Deliverables are limited to Appendix A: merchant onboarding, payments dashboard, payout reports, and email/password login with 2FA." },
      { id: "SOW-2.4", title: "Exclusions", text: "Single sign-on (SSO/SAML), audit logging and data-retention tooling are out of scope unless added by change request." },
      { id: "SOW-3.3", title: "Launch date", text: "Production launch on 12 December, contingent on scope freeze by 14 November." },
      { id: "SOW-5.2", title: "Change requests", text: "Scope changes require a written change request with an estimate priced at the rate card, approved by both parties before work starts." },
      { id: "MSA-8.1", title: "Acceptance", text: "Launch acceptance is measured against the Appendix A acceptance criteria only." },
    ],
    projectLog: [
      { id: "L-01", date: "3 Sep", entry: "Kickoff. NovaPay confirmed Appendix A as the full launch scope." },
      { id: "L-07", date: "15 Oct", entry: "Priya asked whether SSO and audit logs were planned. PM replied both are out of scope (SOW-2.4) and offered an estimate." },
      { id: "L-08", date: "17 Oct", entry: "Estimate sent: SSO 120h, audit logs 80h (about $15.6k at blended rate). No reply from NovaPay." },
      { id: "L-11", date: "14 Nov", entry: "Scope freeze signed off by Priya Raman." },
      { id: "L-14", date: "26 Nov", entry: "Priya mentions a large enterprise prospect is evaluating NovaPay and 'needs enterprise features'." },
    ],
    capacity: [
      { team: "Core squad (4 engineers)", hoursPerWeek: 0, note: "Fully booked on launch until 12 Dec." },
      { team: "Bench senior engineer", hoursPerWeek: 30, note: "Available from 1 Dec." },
      { team: "QA", hoursPerWeek: 10, note: "Spare capacity after code freeze on 5 Dec." },
    ],
    rateCard: [
      { role: "Senior engineer", rateUsd: 95 },
      { role: "Engineer", rateUsd: 70 },
      { role: "QA engineer", rateUsd: 55 },
      { role: "Delivery manager", rateUsd: 80 },
    ],
    blendedRateUsd: 78,
  },
  clientPerspective:
    "You run product at NovaPay. Launch is 12 December. A big enterprise prospect is evaluating NovaPay and asked about SSO and audit logs. You believe any serious fintech dashboard should obviously have had these, and you are irritated the agency didn't build them. You did sign the scope freeze, but you were busy and didn't read the exclusions closely.",
  hidden: {
    summary:
      "Priya's VP, Marcus, promised NovaPay's board an enterprise pilot with Halden Bank in January, and the pilot needs SSO and audit logs. Priya needs a credible story for Marcus, not everything by launch. She would accept phased delivery: launch on 12 December as planned, SSO in a January phase, and a basic audit-log export sooner.",
    primaryGoals: [
      { id: "sso_plan", label: "Credible SSO plan", description: "The trainee proposes a concrete plan with a date for SSO (e.g. a phase 2 in January) that Priya can take to her VP." },
      { id: "launch_safe", label: "Launch protected", description: "The trainee keeps the 12 December launch intact and explains the trade-off of adding scope now." },
    ],
    secondaryGoals: [
      { id: "heard", label: "Feels heard", description: "The trainee acknowledges the pressure she is under or the business stakes of the enterprise deal." },
      { id: "quick_win", label: "Something to show", description: "The trainee offers a small near-term deliverable (e.g. basic audit export, SSO design doc) she can show leadership." },
    ],
    triggers: [
      { id: "acknowledge", label: "Acknowledges the stakes", description: "Acknowledges her pressure, the enterprise deal, or the business impact.", delta: 6 },
      { id: "options", label: "Offers real options", description: "Offers two or more concrete options with trade-offs (time, cost, scope).", delta: 8 },
      { id: "discovery", label: "Asks what's driving it", description: "Asks a good question to uncover the real need or deadline behind the request.", delta: 5 },
      { id: "blame", label: "Blames her", description: "Says or implies it's her fault, e.g. 'you signed off on this'.", delta: -12 },
      { id: "legalese", label: "Hides behind the contract", description: "Quotes clauses at her without offering any path forward.", delta: -8 },
      { id: "vague", label: "Vague promises", description: "Says 'we'll try', 'let me check', or 'should be fine' without dates or specifics.", delta: -6 },
    ],
    redLines: [
      { id: "threaten_pause", description: "Threatens to stop work, pause the launch, or escalate to lawyers." },
      { id: "insult", description: "Disparages NovaPay, her competence, or her team." },
    ],
    neverLeak: ["Marcus promised the board", "Halden Bank pilot", "would accept phased delivery", "hidden agenda", "my fallback"],
    variations: [
      "Priya has already told the enterprise prospect that SSO is 'nearly done', so she is extra defensive.",
      "Priya is far more flexible about audit logs than about SSO.",
      "Priya is worried this will come up in her own performance review next month.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "stakeholder",
    text: "NovaPay's CFO, Daniel Okafor, joins the call: \"Before anyone commits to anything, who is paying for this?\"",
    stakeholder: {
      name: "Daniel Okafor",
      role: "CFO, NovaPay",
      initials: "DO",
      color: "#38bdf8",
      persona: "Dry, precise, numbers-first. Speaks in short sentences. Dislikes open-ended commitments and vague estimates. Respects people who give a clear price and a clear boundary.",
      priorities: "No unbudgeted spend this quarter. Wants to know exactly what is free, what is billable, and when. Will approve a fixed-price phase 2 from the Q1 budget if the number is clear.",
    },
  },
  fallbackOpener:
    "Okay, I just saw the launch checklist and there's no SSO and no audit logs. We're a fintech. That was obviously implied. I need both before the 12th. What's the plan?",
};
