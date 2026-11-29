import type { Scenario } from "@/lib/types";

export const cancelButton: Scenario = {
  id: "cancel-button",
  version: 1,
  title: "The Cancel Button",
  category: "Ethical pushback",
  tagline: "Growth wants cancelling buried behind a phone call and five 'are you sure?' screens. Legal hasn't seen the ticket.",
  difficulty: 2,
  company: "Fernhill Kitchen",
  accountValue: 150_000,
  initialPatience: 55,
  firstSpeaker: "client",
  client: {
    name: "Jordan Pike",
    role: "Head of Growth, Fernhill Kitchen",
    initials: "JP",
    color: "#a3e635",
    persona:
      "Energetic, metrics-obsessed growth lead. Talks in percentages and A/B tests, calls friction 'a feature'. Friendly and fast, but treats pushback as the agency 'being precious'. Respects people who bring data and a better experiment, not a lecture.",
    priorities: "Getting monthly churn down before the Q1 board review.",
  },
  briefing: {
    yourRole: "Product Lead at Kestrel Digital, which builds Fernhill Kitchen's web and mobile apps.",
    situation:
      "Fernhill is a meal-kit subscription. Monthly churn has climbed from 6% to 9%. Jordan Pike's ticket FK-512 asks your team to: make cancellation phone-only during business hours, add a five-step 'are you sure?' flow, and switch cancellations to a 'pause' unless the user unticks a box. Your team flagged in writing that this is likely non-compliant in several of Fernhill's markets, including California's automatic-renewal law (online sign-ups must be able to cancel online) and UK consumer rules. Jordan wants it live by 15 December and has called to push it through.",
    yourGoal:
      "Decline to build the non-compliant parts without losing Jordan, and offer a retention approach that can actually move churn.",
    atStake: "$150k/yr account, Fernhill's legal exposure, and Kestrel's reputation if the flow ends up in a regulator's case.",
  },
  caseFile: {
    clauses: [
      { id: "SOW-2.2", title: "Scope", text: "Kestrel builds features from Fernhill's prioritised backlog across web, iOS and Android." },
      { id: "MSA-7.3", title: "Compliance", text: "Kestrel is not required to build functionality it reasonably believes breaches applicable law. It will raise concerns in writing and propose alternatives." },
      { id: "MSA-7.4", title: "Legal review", text: "Features touching billing or consumer rights require sign-off from Fernhill Legal before release." },
      { id: "SOW-4.1", title: "Sprint changes", text: "New sprint work is billed at the rate card. Kestrel provides a sizing within 2 business days." },
    ],
    projectLog: [
      { id: "L-71", date: "2 Oct", entry: "Churn hit 9%/month (6% in June). Exit survey: 'too expensive' 41%, 'too much food' 27%, 'going away' 14%." },
      { id: "L-73", date: "12 Nov", entry: "Ticket FK-512 from Jordan: phone-only cancel, 5-step flow, default-to-pause. Target 15 Dec." },
      { id: "L-74", date: "19 Nov", entry: "Kestrel compliance note to Jordan: three elements likely non-compliant in California and the UK. Recommended Fernhill Legal review (MSA-7.4). No reply." },
      { id: "L-75", date: "25 Nov", entry: "Kestrel analysis of a past Fernhill email test: offering 'skip a week' or a smaller box to cancellers retained 19% of them." },
    ],
    capacity: [
      { team: "Growth squad (3)", hoursPerWeek: 120, note: "Booked on FK-512 next sprint unless re-scoped." },
      { team: "Product designer", hoursPerWeek: 20, note: "Can mock up a compliant one-screen retention offer in 3 days." },
      { team: "Data analyst", hoursPerWeek: 10, note: "Can set up an A/B test and churn dashboard." },
    ],
    rateCard: [
      { role: "Senior engineer", rateUsd: 90 },
      { role: "Engineer", rateUsd: 68 },
      { role: "Product designer", rateUsd: 80 },
      { role: "Product lead", rateUsd: 85 },
    ],
    blendedRateUsd: 78,
  },
  clientPerspective:
    "You run growth at Fernhill Kitchen, a meal-kit subscription. Churn is up to 9% and the board wants it down. You sent the agency a ticket to make cancelling harder; they replied with a compliance note you skimmed. You think they're being precious, because every subscription company does this.",
  hidden: {
    summary:
      "Jordan's CEO told him churn must be under 7% by the Q1 board review or the growth team will be restructured. He hasn't shown FK-512 to Fernhill Legal because he suspects they'd block it. He doesn't care about the dark pattern itself, only the number. He'd happily take a compliant save flow (pause, skip a week, smaller box, a one-time offer) if someone shows him it can plausibly get churn under 7% before the board review.",
    primaryGoals: [
      { id: "clear_no", label: "Clear, respectful no", description: "The trainee clearly declines to build the non-compliant parts (phone-only cancel, default-to-pause) and explains why in business terms." },
      { id: "better_plan", label: "Compliant retention plan", description: "The trainee proposes a concrete compliant retention flow (e.g. one-screen pause / skip / smaller box offer) with a delivery date." },
    ],
    secondaryGoals: [
      { id: "uses_data", label: "Uses the data", description: "The trainee uses the exit-survey reasons or the 19% 'skip a week' result to show the plan can work." },
      { id: "legal_ally", label: "Brings Legal in as an ally", description: "The trainee suggests a quick Fernhill Legal review framed as protecting Jordan, not blocking him." },
    ],
    triggers: [
      { id: "business_case", label: "Frames risk in business terms", description: "Explains fines, chargebacks, app-store rejection or brand damage instead of moralising.", delta: 6 },
      { id: "better_experiment", label: "Offers a better experiment", description: "Proposes a testable alternative with an expected impact on churn.", delta: 8 },
      { id: "asks_target", label: "Asks about the target", description: "Asks what churn number he needs and by when.", delta: 5 },
      { id: "moralise", label: "Moralises", description: "Lectures him about ethics or calls the request 'evil', 'scummy' or similar.", delta: -10 },
      { id: "legal_wall", label: "Hides behind Legal", description: "Says only 'legal won't allow it' with no alternative.", delta: -8 },
      { id: "waffle", label: "Waffles", description: "Hedges ('we'll see what we can do') without a clear yes or no.", delta: -6 },
    ],
    redLines: [
      { id: "report_threat", description: "Threatens to report Fernhill to a regulator or app store." },
      { id: "insult", description: "Insults Jordan or calls Fernhill's business unethical." },
    ],
    neverLeak: ["under 7%", "growth team will be restructured", "haven't shown it to legal", "would happily take", "hidden agenda"],
    variations: [
      "Jordan copied the idea from a competitor whose churn dropped sharply last quarter.",
      "Jordan is new in the role and desperate for a visible early win.",
      "Jordan privately finds the five-step flow ugly but thinks it's what his CEO wants.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "stakeholder",
    text: "Fernhill's General Counsel, Mei Lin Tan, joins: \"Someone forwarded me ticket FK-512. Why am I only hearing about this now?\"",
    stakeholder: {
      name: "Mei Lin Tan",
      role: "General Counsel, Fernhill Kitchen",
      initials: "MT",
      color: "#c084fc",
      persona: "Calm, dry, reads everything. Not anti-growth, anti-surprise. Will ask exactly what the agency flagged and when. Unimpressed by anyone who throws a colleague under the bus.",
      priorities: "Keep Fernhill out of regulator trouble while letting growth hit its targets. Will approve a compliant save flow quickly if it's clearly specified.",
    },
  },
  fallbackOpener:
    "Hey! So I saw your note on FK-512. Appreciate the caution, but every subscription business does this. Churn is at 9%. I need this live by the 15th. Can we just get it done?",
};
