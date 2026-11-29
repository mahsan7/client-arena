export type Technique = {
  id: string;
  name: string;
  when: string;
  how: string;
  example: string;
  keywords: string[];
};

export const PLAYBOOK: Technique[] = [
  {
    id: "label-emotion",
    name: "Label the emotion",
    when: "The client is angry, stressed or feels let down.",
    how: "Name what they are feeling and why, before any facts or solutions. Don't argue with the feeling.",
    example: "It sounds like this has put you in a really difficult spot with your leadership.",
    keywords: ["angry", "frustrated", "upset", "stress", "pressure", "furious", "escalation", "emotion"],
  },
  {
    id: "own-your-part",
    name: "Own your part first",
    when: "Something went wrong and your side contributed, even partly.",
    how: "State plainly what your team got wrong, in the first person, before mentioning anything the client did.",
    example: "Our release triggered this, and our alerting took 19 minutes to page us. That's on us.",
    keywords: ["outage", "incident", "mistake", "blame", "fault", "responsibility", "deploy", "delay", "missed"],
  },
  {
    id: "discovery-question",
    name: "Ask the question behind the question",
    when: "The demand seems extreme, sudden or out of character.",
    how: "Ask an open question about what's driving the request: the deadline, the audience, the decision it supports.",
    example: "Help me understand what's driving the timing. Who needs to see this, and by when?",
    keywords: ["demand", "why", "need", "deadline", "driver", "underlying", "discount", "scope", "board"],
  },
  {
    id: "options-not-no",
    name: "Give options, not a no",
    when: "The client asks for something you can't give as asked.",
    how: "Offer two or three concrete options, each with its trade-off in time, cost or scope, and let them choose.",
    example: "Option A: launch on the 12th and add SSO in a January phase. Option B: slip launch two weeks and include it.",
    keywords: ["scope", "feature", "request", "no", "options", "trade-off", "phase", "alternatives"],
  },
  {
    id: "trade-dont-cave",
    name: "Trade, don't cave",
    when: "Price or free work is on the table.",
    how: "Never concede without getting something back: term length, scope reduction, payment terms, a case study.",
    example: "We can get closer to your number if we move to a 24-month term and scale Squad B to part-time.",
    keywords: ["discount", "price", "cost", "free", "renewal", "budget", "cheaper", "competitor", "credit"],
  },
  {
    id: "anchor-on-value",
    name: "Anchor on value",
    when: "The client compares you on price alone.",
    how: "Quantify the outcomes you've delivered and the cost and risk of switching before discussing numbers.",
    example: "Your own QBR credited the dispatch module with $1.2M a year in fuel savings. Let's protect that.",
    keywords: ["competitor", "cheaper", "value", "roi", "price", "quote", "switch", "renewal"],
  },
  {
    id: "bad-news-fast",
    name: "Bad news first, then the plan",
    when: "You have to deliver a delay or a problem.",
    how: "Say the bad news in the first two sentences with the new date. Then the cause in one line, then the plan.",
    example: "The full MVP will land on 8 January, three weeks late. Intake and booking will be demo-ready on the 18th.",
    keywords: ["delay", "late", "slip", "bad news", "deadline", "missed", "demo", "date"],
  },
  {
    id: "facts-and-timeline",
    name: "Facts and a timeline",
    when: "The client needs to explain something to their own leadership.",
    how: "Give precise times, numbers and next-step dates. Offer something in writing they can forward.",
    example: "You'll have a written root-cause summary by 7am tomorrow, with the full timeline and prevention steps.",
    keywords: ["board", "report", "rca", "root cause", "timeline", "facts", "explain", "write-up"],
  },
  {
    id: "separate-person-problem",
    name: "Raise their part without blame",
    when: "The client also contributed to the problem.",
    how: "Present it as a shared fact found in the logs, after owning your part, and pair it with a joint fix.",
    example: "The logs also show a timeout change at 10:05. Together those two changes caused it, so let's put a joint change review in place.",
    keywords: ["config", "their fault", "contributed", "shared", "client change", "dependency", "logs"],
  },
  {
    id: "price-the-change",
    name: "Make the cost visible",
    when: "The client expects extra work for free.",
    how: "Acknowledge the need, then show the effort and price via a change request, so the decision is theirs and explicit.",
    example: "SSO is about 120 hours. I'll send a change request today so your team can decide with real numbers.",
    keywords: ["free", "implied", "scope creep", "change request", "extra", "estimate", "cost", "who pays"],
  },
  {
    id: "known-vs-unknown",
    name: "Separate what you know from what you don't",
    when: "You are disclosing an incident, breach or failure that is still being investigated.",
    how: "State the confirmed facts with numbers, name the open questions explicitly, and say when you'll have answers. Never fill gaps with reassurance.",
    example: "Confirmed: 41,000 records, three downloads from two unknown IPs. Not yet known: who they are. You'll have the forensic report by 6pm.",
    keywords: ["breach", "data", "exposed", "leak", "security", "investigation", "disclose", "unknown", "regulator", "chatbot"],
  },
  {
    id: "no-to-method",
    name: "No to the method, yes to the goal",
    when: "The client asks for something you shouldn't build: non-compliant, unethical or harmful.",
    how: "Agree with the business goal out loud, decline the specific method in business terms (risk, cost, brand), then offer a better way to hit the same number.",
    example: "Getting churn under control is the right goal. Phone-only cancel puts you at legal risk; a one-screen pause offer kept 19% of cancellers in your last test.",
    keywords: ["ethical", "compliance", "legal", "dark pattern", "cancel", "churn", "refuse", "push back", "won't build"],
  },
  {
    id: "safe-money-talk",
    name: "Make money talk safe",
    when: "Payments are late, or the client is avoiding a commercial conversation.",
    how: "Name the issue plainly and without blame, ask an open question about what's going on, then propose a structure with amounts and dates.",
    example: "We've got $56k overdue and I'd rather solve it together than send more reminders. What's happening on your side with cash right now?",
    keywords: ["invoice", "overdue", "payment", "unpaid", "cash", "collections", "late"],
  },
  {
    id: "name-the-behaviour",
    name: "Name the behaviour, set the standard",
    when: "The client has treated your team badly, or is demanding someone be punished.",
    how: "Describe what happened factually, without labelling the person. State the standard you expect going forward, then move to fixing the underlying problem together.",
    example: "Calling Mia's work embarrassing in front of fourteen people isn't how we work. If there's a concern about anyone on my team, bring it to me directly and I'll act on it.",
    keywords: ["respect", "rude", "abusive", "humiliat", "boundary", "my team", "engineer off", "remove her", "remove him", "standup"],
  },
  {
    id: "lose-gracefully",
    name: "Lose gracefully",
    when: "The client is leaving or has decided against you.",
    how: "Accept the decision without arguing it. Make their transition safe, charge fairly for the work, and leave the door open with a check-in or a reference.",
    example: "We respect the decision. Let's make sure January is safe: staged handover, our on-call on standby through peak, and a check-in in February.",
    keywords: ["leaving", "notice", "handover", "transition", "offboard", "switching", "new vendor", "goodbye"],
  },
  {
    id: "confirm-next-steps",
    name: "Close with next steps",
    when: "The conversation is converging.",
    how: "Summarize what was agreed, who does what, and by when. Ask them to confirm.",
    example: "So: launch on the 12th, SSO change request by Friday, phase 2 kickoff on 6 January. Does that work?",
    keywords: ["agree", "next steps", "summary", "close", "confirm", "plan", "wrap"],
  },
];

export function searchPlaybook(query: string, limit = 3): Technique[] {
  const q = query.toLowerCase();
  const scored = PLAYBOOK.map((t) => {
    let score = 0;
    for (const k of t.keywords) if (q.includes(k)) score += 2;
    for (const w of q.split(/\W+/).filter((w) => w.length > 3)) {
      if (t.when.toLowerCase().includes(w) || t.name.toLowerCase().includes(w)) score += 1;
    }
    return { t, score };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.t);
}
