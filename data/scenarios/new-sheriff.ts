import type { Scenario } from "@/lib/types";

export const newSheriff: Scenario = {
  id: "new-sheriff",
  version: 1,
  title: "The New Sheriff",
  category: "Stakeholder change",
  tagline: "Your champion just left. Her replacement thinks agencies are a tax, and has given you 20 minutes.",
  difficulty: 2,
  company: "Trailhead Outfitters",
  accountValue: 360_000,
  initialPatience: 45,
  firstSpeaker: "client",
  client: {
    name: "Kavya Iyer",
    role: "VP Engineering, Trailhead Outfitters",
    initials: "KI",
    color: "#818cf8",
    persona:
      "Ex-Big-Tech engineering leader, two weeks into the job. Blunt, data-driven, a little impatient. Asks 'why can't my own team do this?' and 'what's your cycle time?'. Dislikes sales talk and relationship small-talk. Respects people who admit weaknesses and come with numbers.",
    priorities: "Showing her new CEO, within her first 90 days, that engineering can ship faster for less.",
  },
  briefing: {
    yourRole: "Engagement Director at Kestrel Digital, which runs Trailhead's e-commerce site and mobile app.",
    situation:
      "Your long-time champion, CTO Greg Ellison, left Trailhead last month. His replacement, VP Engineering Kavya Iyer, started two weeks ago and booked a 20-minute 'vendor review'. Before leaving, Greg warned you she favours in-house teams. Trailhead's in-house team is three junior engineers. Your web squad has delivered strong results, but your mobile squad has slipped since a staffing change, and you're halfway through a mobile relaunch due in March. The contract allows termination on 60 days' notice.",
    yourGoal:
      "Earn a second meeting. Show your value with evidence, own what isn't working, and offer a model that fits her goals, even if that means a smaller engagement over time.",
    atStake: "$360k/yr account and the March mobile relaunch your team is halfway through.",
  },
  caseFile: {
    clauses: [
      { id: "MSA-14.1", title: "Termination", text: "Either party may terminate for convenience on 60 days' written notice." },
      { id: "MSA-14.3", title: "Transition", text: "On termination, Kestrel provides transition assistance at rate-card prices." },
      { id: "SOW-1.3", title: "Team", text: "Squad A (web, 4 engineers) and Squad B (mobile, 3 engineers), plus a part-time delivery manager." },
      { id: "SOW-6.2", title: "Documentation", text: "Kestrel maintains architecture docs and runbooks in Trailhead's wiki." },
    ],
    projectLog: [
      { id: "L-101", date: "Jun", entry: "Squad A shipped the checkout rebuild: conversion +8% (Trailhead analytics)." },
      { id: "L-103", date: "Sep", entry: "Mobile relaunch milestone slipped 3 weeks after a Kestrel staffing change on Squad B." },
      { id: "L-105", date: "31 Oct", entry: "Greg Ellison (CTO) left Trailhead." },
      { id: "L-106", date: "Nov", entry: "Squad B cycle time 9 days vs Squad A's 4; velocity down 20% vs Q2. New Squad B lead joined in October." },
      { id: "L-107", date: "14 Nov", entry: "Kavya Iyer started as VP Engineering." },
    ],
    capacity: [
      { team: "Squad A (web, 4)", hoursPerWeek: 160, note: "Strong; drove the conversion uplift." },
      { team: "Squad B (mobile, 3)", hoursPerWeek: 120, note: "Recovering under a new lead; March relaunch at risk without changes." },
      { team: "Delivery manager", hoursPerWeek: 20, note: "Part-time across both squads." },
    ],
    rateCard: [
      { role: "Senior engineer", rateUsd: 105 },
      { role: "Engineer", rateUsd: 78 },
      { role: "Delivery manager", rateUsd: 85 },
    ],
    blendedRateUsd: 90,
  },
  clientPerspective:
    "You're the new VP Engineering at Trailhead Outfitters, two weeks in. You think agencies are expensive and slow, and your instinct is to bring engineering in-house. You've given the agency's director 20 minutes. You're open to being surprised, but you doubt you will be.",
  hidden: {
    summary:
      "Kavya's CEO cares above all about the March mobile relaunch landing on time; it's her first real test. Her actual plan is gradual: hire 6 engineers over the next year and shrink the agency as they ramp up. She'd keep Kestrel if they are honest about Squad B, commit to March with a concrete fix, and propose a model (co-staffing, mentoring, build-operate-transfer) that helps her hire and upskill her own team. A defensive vendor pitch gets the 60-day notice.",
    primaryGoals: [
      { id: "owns_squad_b", label: "Owns Squad B's slump", description: "The trainee acknowledges Squad B's slip and velocity drop and gives a concrete fix." },
      { id: "growth_model", label: "Model that grows her team", description: "The trainee proposes an engagement model that builds up her in-house team (co-staffing, mentoring, build-operate-transfer), even if Kestrel shrinks over time." },
    ],
    secondaryGoals: [
      { id: "evidence", label: "Brings evidence", description: "The trainee backs claims with numbers such as the +8% checkout conversion." },
      { id: "march", label: "Protects the March relaunch", description: "The trainee commits to the March relaunch with checkpoints she can track." },
    ],
    triggers: [
      { id: "numbers", label: "Talks in numbers", description: "Uses concrete metrics rather than adjectives.", delta: 6 },
      { id: "admits", label: "Admits a weakness first", description: "Raises what hasn't gone well before she does.", delta: 8 },
      { id: "her_goals", label: "Asks about her goals", description: "Asks what success looks like for her first 90 days or for her CEO.", delta: 5 },
      { id: "sales_pitch", label: "Sales pitch", description: "Generic agency talk: 'trusted partner', 'synergy', 'we're like family'.", delta: -8 },
      { id: "leans_on_greg", label: "Leans on Greg", description: "Says 'Greg always…' or relies on the old relationship.", delta: -6 },
      { id: "defends_b", label: "Defends Squad B", description: "Excuses or denies Squad B's slump.", delta: -10 },
    ],
    redLines: [
      { id: "disparage_team", description: "Disparages Trailhead's in-house engineers as not capable." },
      { id: "hostage", description: "Implies Trailhead can't cope without Kestrel or that a transition will be made painful." },
    ],
    neverLeak: ["CEO cares above all", "hire 6 engineers", "would keep Kestrel if", "first real test", "hidden agenda"],
    variations: [
      "Kavya led a successful in-housing at her last company and is proud of it.",
      "The CFO has asked Kavya to cut engineering spend by 20% next year.",
      "Kavya privately worries her junior in-house engineers aren't ready to own the mobile app.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "event",
    text: "Kavya forwards a message from her CEO that just arrived: he wants a yes or no on the March relaunch by Friday.",
    document: {
      title: "Message from Owen Bradley, CEO (forwarded by Kavya)",
      text: "Kavya, need a straight answer by Friday: is the app relaunch happening in March or not? The spring campaign is built around it. If the agency can't commit, start planning the transition.",
    },
  },
  fallbackOpener:
    "Thanks for coming in. I'll be honest: I've run in-house teams my whole career and I'm not convinced we need an agency at this scale. You've got 20 minutes. Tell me why I shouldn't bring this in-house.",
};
