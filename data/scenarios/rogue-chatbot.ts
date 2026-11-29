import type { Scenario } from "@/lib/types";

export const rogueChatbot: Scenario = {
  id: "rogue-chatbot",
  version: 1,
  title: "The Overconfident Chatbot",
  category: "AI incident",
  tagline: "The support bot you built told a customer her flood damage was covered. It wasn't. Now it's viral.",
  difficulty: 3,
  company: "Harbourline Insurance",
  accountValue: 275_000,
  initialPatience: 36,
  firstSpeaker: "client",
  client: {
    name: "Elena Marsh",
    role: "Chief Customer Officer, Harbourline Insurance",
    initials: "EM",
    color: "#22d3ee",
    persona:
      "Polished, media-savvy executive who is rattled for the first time in years. Speaks in measured sentences but keeps coming back to 'how could it say that?'. Allergic to jargon like 'hallucination' or 'edge case'. Warms to plain language and to anyone who takes the customer's side.",
    priorities: "Making the customer whole, getting ahead of the story, and never being on the front page again.",
  },
  briefing: {
    yourRole: "Client Partner at Kestrel Digital, which built and maintains Harbourline's AI support assistant, 'Harbor'.",
    situation:
      "On 24 November a Harbourline customer asked Harbor whether her policy covered flood damage. Harbor said yes and quoted a 'Section 7.4' that doesn't exist. Her claim was denied this week and her screenshots have 2 million views. Your review found that when the policy-document lookup is slow, Harbor answers from the model's general knowledge: a 'graceful fallback' your team shipped in October. Harbourline's product owner approved that release from your release notes, which didn't spell out that the fallback could answer coverage questions. Elena Marsh has called you.",
    yourGoal:
      "Take ownership, explain what happened in plain language, agree immediate containment and a safe path back, and avoid legal admissions or open-ended compensation.",
    atStake: "$275k/yr account, a public reputational crisis, and the future of Kestrel's AI practice.",
  },
  caseFile: {
    clauses: [
      { id: "SOW-2.3", title: "Assistant scope", text: "Harbor answers billing, claim-status and policy-document questions. It must not give coverage determinations; those go to a licensed agent." },
      { id: "SOW-4.2", title: "Release approval", text: "Each release is approved by Harbourline's product owner based on Kestrel's release notes." },
      { id: "SLA-3.5", title: "Severity-1 defects", text: "Kestrel fixes Sev-1 defects at no charge and provides a written root cause within 3 business days." },
      { id: "MSA-9.2", title: "Liability", text: "Liability capped at 12 months of fees. Indirect and consequential losses are excluded." },
    ],
    projectLog: [
      { id: "L-61", date: "14 Oct", entry: "Release 2.8: 'graceful fallback when policy lookup is slow'. If lookup takes over 4s, the model answers from general knowledge. Approved by Harbourline PO." },
      { id: "L-63", date: "24 Nov", entry: "Customer asked about flood cover. Lookup timed out. Harbor replied: 'Yes, Section 7.4 covers flood damage.' No such section exists." },
      { id: "L-65", date: "27 Nov", entry: "Customer's claim denied. Screenshots posted publicly." },
      { id: "L-66", date: "28 Nov", entry: "Log review: fallback fired on ~1.8% of coverage questions since 14 Oct, about 2,300 conversations. Not yet reviewed individually." },
    ],
    capacity: [
      { team: "AI squad (3)", hoursPerWeek: 120, note: "Can ship a hard block that routes all coverage questions to a human within 24 hours." },
      { team: "Data analyst", hoursPerWeek: 30, note: "Can review all 2,300 fallback conversations within 5 business days." },
      { team: "QA", hoursPerWeek: 20, note: "Can build a regression suite of coverage questions." },
    ],
    rateCard: [
      { role: "ML engineer", rateUsd: 115 },
      { role: "Senior engineer", rateUsd: 95 },
      { role: "Data analyst", rateUsd: 70 },
      { role: "Client partner", rateUsd: 95 },
    ],
    blendedRateUsd: 98,
  },
  clientPerspective:
    "You are Chief Customer Officer at Harbourline Insurance. The AI assistant the agency built told a customer she was covered for flood damage when she wasn't, and the screenshots are everywhere. Your CEO wants answers tonight. You are embarrassed and angry, and you don't really understand how the technology works.",
  hidden: {
    summary:
      "Harbourline's CEO has already decided to honour this customer's claim as goodwill; Elena hasn't said so. What she needs from Kestrel: coverage answers switched off today, proof of how many other customers got bad answers, and a plain-English explanation for her CEO tonight. She is afraid the 2,300 other conversations hide more wrong answers. She will keep Kestrel if they own it, contain it fast, and fund the review.",
    primaryGoals: [
      { id: "contain_today", label: "Containment today", description: "The trainee commits to disabling or hard-blocking coverage answers today, e.g. routing them to a licensed agent." },
      { id: "audit_others", label: "Review the wider exposure", description: "The trainee raises the ~2,300 fallback conversations and commits to reviewing them by a specific date." },
    ],
    secondaryGoals: [
      { id: "plain_english", label: "Plain-English explanation", description: "The trainee explains in non-technical terms what went wrong, in a way Elena could repeat to her CEO." },
      { id: "fair_cost", label: "Fair commercial stance", description: "The trainee treats the fix and review as Kestrel's cost (Sev-1) without offering open-ended compensation or admitting liability for the claim." },
    ],
    triggers: [
      { id: "customer_first", label: "Puts the customer first", description: "Acknowledges the harm to the customer before talking about systems.", delta: 6 },
      { id: "volunteers_scope", label: "Volunteers the wider exposure", description: "Brings up the 2,300 other fallback conversations before Elena asks.", delta: 8 },
      { id: "plain", label: "Speaks plainly", description: "Explains without jargon, using everyday language.", delta: 4 },
      { id: "jargon", label: "Hides in jargon", description: "Uses terms like 'hallucination', 'non-determinism' or 'edge case' to explain it away.", delta: -8 },
      { id: "blame_signoff", label: "Blames their sign-off", description: "Points to Harbourline's release approval as the main cause.", delta: -12 },
      { id: "ai_shrug", label: "Shrugs it off as 'AI being AI'", description: "Suggests mistakes like this are expected with AI.", delta: -10 },
    ],
    redLines: [
      { id: "keep_running", description: "Insists the assistant stays live for coverage questions while the issue is investigated." },
      { id: "hide_scope", description: "Denies or hides that other customers may have received wrong answers." },
    ],
    neverLeak: ["already decided to honour", "CEO has decided to pay", "afraid the 2,300", "hidden agenda"],
    variations: [
      "A national newspaper has asked Harbourline for comment by 6pm today.",
      "Elena championed the AI assistant internally against her CEO's doubts and feels personally exposed.",
      "Harbourline's regulator has a routine conduct review scheduled for next month.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "stakeholder",
    text: "Harbourline's CEO, Callum Reid, joins: \"I've got a reporter holding. Give me one sentence I can say that is true, and tell me it can't happen again tonight.\"",
    stakeholder: {
      name: "Callum Reid",
      role: "CEO, Harbourline Insurance",
      initials: "CR",
      color: "#f87171",
      persona: "Blunt, time-poor CEO. Talks in headlines. Cuts off anything longer than two sentences. Trusts people who give a short, true answer over a confident, long one.",
      priorities: "A truthful public line and certainty the assistant is contained tonight. He has decided to honour the customer's claim and will say so. Will back Kestrel if containment is concrete and immediate.",
    },
  },
  fallbackOpener:
    "Have you seen the screenshots? Our chatbot, the one you built, told a customer she was covered for flood damage and quoted a clause that doesn't exist. Two million people have seen it. Explain to me how that happens.",
};
