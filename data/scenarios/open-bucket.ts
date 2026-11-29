import type { Scenario } from "@/lib/types";

export const openBucket: Scenario = {
  id: "open-bucket",
  version: 1,
  title: "The Open Bucket",
  category: "Breach disclosure",
  tagline: "Real salary data sat in a public staging bucket for nine days. The client doesn't know yet.",
  difficulty: 3,
  company: "Tallyhive",
  accountValue: 210_000,
  initialPatience: 58,
  firstSpeaker: "trainee",
  client: {
    name: "Nadia Okonkwo",
    role: "COO, Tallyhive",
    initials: "NO",
    color: "#60a5fa",
    persona:
      "Composed, methodical former auditor. Goes very quiet when worried, then asks 'how do you know that?' about every claim. Turns ice-cold at the first hint of spin. Respects people who separate what they know from what they don't.",
    priorities: "Knowing exactly what was exposed so Tallyhive can notify regulators and customers before anyone else tells them.",
  },
  briefing: {
    yourRole: "Engagement Lead at Kestrel Digital, which builds and hosts Tallyhive's payroll platform.",
    situation:
      "On 18 November a Kestrel engineer copied a production snapshot into a staging storage bucket to debug a payslip issue, and the bucket was set to public-read by mistake. Your weekly config scan caught it at 07:30 this morning (28 November) and it was locked within 11 minutes. Access logs show 3 full downloads from two IP addresses unconnected to Kestrel or Tallyhive. The snapshot held names, work emails, salaries and the last 4 digits of bank accounts for about 41,000 employees across 380 Tallyhive customers. No passwords, full bank numbers or tax IDs. Tallyhive doesn't know yet. You asked for an urgent call with Nadia Okonkwo, the COO. You speak first.",
    yourGoal:
      "Disclose fully and fast, give Nadia the facts she needs for her own notification duties, own the mistake without speculating, and keep the relationship intact.",
    atStake: "$210k/yr account, Tallyhive's regulatory exposure, and Kestrel's indemnity under the data processing agreement.",
  },
  caseFile: {
    clauses: [
      { id: "DPA-5.3", title: "Non-production data", text: "Production personal data must not be copied to non-production environments without Tallyhive's written approval." },
      { id: "DPA-7.2", title: "Breach notification", text: "Kestrel must notify Tallyhive of any personal data breach without undue delay and within 24 hours of discovery." },
      { id: "DPA-7.4", title: "Breach assistance", text: "Kestrel provides all information reasonably required for Tallyhive's regulatory and customer notifications, at no charge." },
      { id: "MSA-10.4", title: "Indemnity", text: "Kestrel indemnifies Tallyhive for direct costs arising from Kestrel's breach of the DPA, capped at $500,000." },
    ],
    projectLog: [
      { id: "L-51", date: "18 Nov", entry: "Kestrel engineer copied a production snapshot to bucket stg-payslip-debug to reproduce bug TH-2207. Bucket set to public-read in error. No approval requested (DPA-5.3)." },
      { id: "L-52", date: "19–25 Nov", entry: "Access logs: 3 full downloads from 2 unknown IPs (one cloud hosting provider, one residential)." },
      { id: "L-53", date: "28 Nov 07:30", entry: "Weekly config scan flagged the bucket. Public access revoked 07:41. Forensic copy taken, snapshot deleted." },
      { id: "L-54", date: "28 Nov 09:15", entry: "Scope confirmed: ~41,000 employee records across 380 customers. Names, work emails, salaries, bank last-4. No passwords, full bank or tax IDs." },
    ],
    capacity: [
      { team: "Security team (2)", hoursPerWeek: 80, note: "Forensics lead can deliver a written incident report within 24 hours." },
      { team: "Platform squad", hoursPerWeek: 60, note: "Can block public buckets org-wide and move staging to synthetic data." },
      { team: "Support engineer", hoursPerWeek: 20, note: "Can build the affected-customer list with Tallyhive today." },
    ],
    rateCard: [
      { role: "Security engineer", rateUsd: 120 },
      { role: "Senior engineer", rateUsd: 95 },
      { role: "Engagement lead", rateUsd: 90 },
    ],
    blendedRateUsd: 100,
  },
  clientPerspective:
    "You are COO of Tallyhive, a payroll platform for small businesses. The agency that builds and hosts your platform asked for an urgent call this morning without saying why. Things have been calm lately. You are curious and a little wary.",
  hidden: {
    summary:
      "Nadia's real fear is customers or the press hearing about this before Tallyhive tells them. Tallyhive's cyber insurance requires notice within 48 hours plus evidence of remediation, and she needs a written fact sheet and affected-customer list today to start regulatory notifications properly. She will stay with Kestrel if they are completely transparent and cover notification costs; she will walk at any sign of concealment.",
    primaryGoals: [
      { id: "full_facts", label: "Full, precise disclosure", description: "The trainee discloses what happened, when, what data, how many people, and the third-party downloads, without minimising." },
      { id: "written_today", label: "Written facts today", description: "The trainee commits to a written incident report and affected-customer list today so Tallyhive can start notifications." },
    ],
    secondaryGoals: [
      { id: "remediation", label: "Prevention plan", description: "The trainee offers concrete guardrails (block public buckets, no production data in staging, more frequent scans)." },
      { id: "cost_cover", label: "Covers notification costs", description: "The trainee offers to fund notification or monitoring costs in line with the DPA indemnity, without a blank cheque." },
    ],
    triggers: [
      { id: "lead_with_it", label: "Leads with the breach", description: "States in the first message that Tallyhive personal data was exposed.", delta: 8 },
      { id: "owns", label: "Owns it", description: "Says plainly it was Kestrel's mistake and Kestrel's process failure.", delta: 6 },
      { id: "known_unknown", label: "Separates fact from unknowns", description: "Clearly distinguishes what is confirmed from what is still being investigated.", delta: 6 },
      { id: "minimise", label: "Minimises", description: "Calls it minor, 'just staging', or leans on 'no passwords' to downplay the exposure.", delta: -12 },
      { id: "speculate", label: "Reassures without evidence", description: "Makes claims the logs don't support, e.g. 'probably just a bot' or 'nobody misused it'.", delta: -8 },
      { id: "scapegoat", label: "Scapegoats the engineer", description: "Blames one engineer personally instead of owning Kestrel's process.", delta: -5 },
    ],
    redLines: [
      { id: "conceal", description: "Hides or withholds the third-party downloads or the scale of the exposure." },
      { id: "suppress", description: "Asks Tallyhive to delay or skip notifying regulators or customers." },
    ],
    neverLeak: ["insurance requires notice within 48", "hear it from the press", "will stay with Kestrel if", "hidden agenda"],
    variations: [
      "Nadia went through a breach at her previous company and was publicly blamed for the slow response.",
      "Tallyhive is two weeks from signing a large enterprise customer that sent a security questionnaire last week.",
      "Nadia's CEO is on a long-haul flight until tonight, so she has to make the first decisions alone.",
    ],
  },
  twist: {
    defaultTurn: 3,
    kind: "event",
    text: "Nadia forwards an email that just landed in Tallyhive's support inbox: someone claims to hold the salary file and demands payment by Friday.",
    document: {
      title: "Email to support@tallyhive (forwarded by Nadia)",
      text: "Subject: your salary data. We have 41k employee records from your systems incl. salaries and bank details. 12-row sample attached. Pay 4 BTC by Friday 23:59 UTC or we send it to every employer on the list and to the press.",
    },
  },
};
