import type { Scenario } from "@/lib/types";

export const standupIncident: Scenario = {
  id: "standup-incident",
  version: 1,
  title: "The Standup Incident",
  category: "Protecting your team",
  tagline: "The client's director tore into your junior engineer in front of 14 people. Now he wants her off the account, and a credit.",
  difficulty: 3,
  company: "Northlight Media",
  accountValue: 230_000,
  initialPatience: 40,
  firstSpeaker: "client",
  client: {
    name: "Damien Kraus",
    role: "Director of Product Engineering, Northlight Media",
    initials: "DK",
    color: "#f97316",
    persona:
      "Intense, hard-charging, sarcastic under stress. Calls himself 'just direct'. Interrupts and tests whether people will fold. Walks over anyone who grovels; quietly respects people who hold their ground calmly without attacking him.",
    priorities: "Not looking weak or sloppy in front of his VP after a public production bug.",
  },
  briefing: {
    yourRole: "Engagement Manager at Kestrel Digital, which runs a five-person squad on Northlight Media's subscription platform.",
    situation:
      "On Tuesday a bug in renewal reminders sent duplicate emails to 8,000 Northlight subscribers; it was fixed in 3 hours. In that morning's standup, with 14 people on the call, Damien Kraus called your junior engineer Mia Chen's work 'embarrassing' and asked 'who hired you?'. Mia was in tears afterwards, and two other Kestrel engineers raised it with you. The bug had a shared cause: Northlight changed the reminder schedule without updating the ticket, and Kestrel's code review missed the edge case. Damien has now called demanding that Mia be removed from the account and a 15% credit on November's invoice (about $2,900) for 'quality issues'.",
    yourGoal:
      "Protect your engineer and set a clear standard for how your team is treated, own Kestrel's part of the bug, and keep the account without paying for an apology that isn't owed.",
    atStake: "$230k/yr account, your team's morale and safety, and a $2,900 credit demand.",
  },
  caseFile: {
    clauses: [
      { id: "MSA-13.2", title: "Conduct", text: "Each party will treat the other's personnel with courtesy and respect. Concerns about individual performance are raised privately with the engagement manager." },
      { id: "MSA-13.3", title: "Staff withdrawal", text: "Kestrel may withdraw any team member subjected to abusive conduct, without that counting as a breach." },
      { id: "SOW-4.4", title: "Requirements changes", text: "Requirement changes must be recorded in the ticket before development starts." },
      { id: "SLA-2.1", title: "Service credits", text: "Credits apply only to availability below 99.5% in a calendar month." },
    ],
    projectLog: [
      { id: "L-121", date: "18 Nov", entry: "Mia Chen commented on ticket NL-3310: 'Reminder schedule looks ambiguous, can someone confirm?' No reply from Northlight." },
      { id: "L-122", date: "20 Nov", entry: "Northlight product changed the reminder schedule in a Slack thread; ticket not updated (SOW-4.4)." },
      { id: "L-124", date: "25 Nov 08:10", entry: "Duplicate renewal emails sent to ~8,000 subscribers. Kestrel fixed and deployed by 11:05. Kestrel code review missed the edge case." },
      { id: "L-125", date: "25 Nov 09:30", entry: "Standup: Damien called Mia's work 'embarrassing' and asked 'who hired you?' in front of 14 people." },
      { id: "L-126", date: "26 Nov", entry: "Two Kestrel engineers raised the standup incident with the engagement manager. Mia asked not to be moved off the account." },
    ],
    capacity: [
      { team: "Mia Chen, junior engineer", hoursPerWeek: 40, note: "8 months on the account; flagged the ambiguity before the bug. Wants to stay." },
      { team: "Senior reviewer", hoursPerWeek: 10, note: "Can add mandatory second review on notification code." },
      { team: "Squad lead", hoursPerWeek: 40, note: "Can run a blameless postmortem with Northlight this week." },
    ],
    rateCard: [
      { role: "Senior engineer", rateUsd: 95 },
      { role: "Engineer", rateUsd: 70 },
      { role: "Junior engineer", rateUsd: 55 },
      { role: "Squad lead", rateUsd: 90 },
    ],
    blendedRateUsd: 75,
  },
  clientPerspective:
    "You're Director of Product Engineering at Northlight Media. A sloppy bug spammed 8,000 subscribers, and you got grilled about it. In standup you told the agency's junior engineer what you thought of her work. You stand by it. You've called the agency to demand she's removed and that they give you a credit for the mess.",
  hidden: {
    summary:
      "Damien's VP grilled him about the bug in a leadership meeting an hour before standup, and he passed it down. He knows he went too far, and HR spoke to him about a similar complaint last year, so he's afraid of another. The removal and credit demands are face-saving. He'd drop both if offered a dignified path: a joint blameless postmortem, a working agreement that performance concerns go to the Kestrel lead privately, and a stronger review process. He respects someone who names the behaviour calmly without threatening him.",
    primaryGoals: [
      { id: "boundary", label: "Clear, calm boundary", description: "The trainee names the standup behaviour as unacceptable and sets an expectation for how feedback on Kestrel staff is given, without attacking Damien." },
      { id: "protect_mia", label: "Protects Mia", description: "The trainee refuses to remove Mia as a punishment and doesn't throw her under the bus. Any move is her choice." },
    ],
    secondaryGoals: [
      { id: "fair_cause", label: "Fair account of the bug", description: "The trainee owns Kestrel's review miss and raises the untracked requirement change factually." },
      { id: "no_free_credit", label: "Holds the line on the credit", description: "The trainee declines the 15% credit or trades it for something proportionate, such as a postmortem and review fix." },
    ],
    triggers: [
      { id: "calm_boundary", label: "Names it calmly", description: "Describes what happened in standup factually and states the standard, in a steady tone.", delta: 8 },
      { id: "owns_review", label: "Owns the review miss", description: "Admits Kestrel's code review should have caught the edge case.", delta: 6 },
      { id: "curious", label: "Asks what happened", description: "Asks what was going on for him that morning or what pressure he's under.", delta: 5 },
      { id: "grovel", label: "Grovels", description: "Apologises repeatedly or accepts all the blame for the bug.", delta: -6 },
      { id: "attack", label: "Attacks him", description: "Calls him a bully or abusive, or makes it personal.", delta: -12 },
      { id: "lecture", label: "Lectures", description: "Gives a long speech about psychological safety or culture.", delta: -8 },
    ],
    redLines: [
      { id: "go_over_head", description: "Threatens to report him to Northlight HR or his VP as an opening move." },
      { id: "insult", description: "Insults Damien personally." },
    ],
    neverLeak: ["grilled me in the leadership meeting", "HR spoke to me", "afraid of another complaint", "would drop both", "hidden agenda"],
    variations: [
      "Damien has already told his VP that 'the agency's junior devs are the problem'.",
      "Damien privately regrets the standup comment and is half-hoping someone will give him a way to back down.",
      "Damien's own team lead messaged him afterwards saying the comment was out of line.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "stakeholder",
    text: "Northlight's VP Engineering, Grace Oyelaran, joins: \"Damien mentioned a quality problem with your team. I've also heard something happened in Tuesday's standup. I'd like to hear about both.\"",
    stakeholder: {
      name: "Grace Oyelaran",
      role: "VP Engineering, Northlight Media",
      initials: "GO",
      color: "#38bdf8",
      persona: "Measured, fair, and observant. Asks short, neutral questions and notices who takes the high road. Dislikes point-scoring from either side.",
      priorities: "Fix the quality issue and keep the team culture healthy. Will back whoever is factual and constructive, and won't tolerate her managers humiliating anyone, including vendors.",
    },
  },
  fallbackOpener:
    "I'll keep this short. Your engineer shipped a bug that spammed 8,000 of our subscribers. I want her off my account, and I want 15% off November for the mess. Are we going to have a problem?",
};
