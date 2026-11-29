import type { Metadata } from "next";
import Link from "next/link";
import {
  Award,
  BarChart3,
  CalendarCheck,
  Check,
  Globe,
  Lock,
  Mic,
  PenTool,
  Share2,
  Sparkles,
  Swords,
  Target,
  Trophy,
  UserCircle,
  Users,
  type LucideIcon,
} from "lucide-react";
import { SCENARIOS } from "@/data/scenarios";
import { Badge, Card } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Roadmap · ClientArena",
  description: "Where ClientArena is heading next: custom and AI-generated scenarios, profiles, XP and unlockable levels.",
};

type Status = "next" | "planned" | "exploring";

const STATUS: Record<Status, { label: string; tone: "brand" | "violet" | "sky" }> = {
  next: { label: "Up next", tone: "brand" },
  planned: { label: "Planned", tone: "violet" },
  exploring: { label: "Exploring", tone: "sky" },
};

type Idea = {
  icon: LucideIcon;
  title: string;
  body: string;
  status: Status;
  /** Tailwind classes for the icon chip. */
  accent: string;
  bullets: string[];
};

const HEADLINE_IDEAS: Idea[] = [
  {
    icon: PenTool,
    title: "Custom scenarios",
    body: "Bring your own difficult client. Fill in a short form and ClientArena turns it into a playable showdown.",
    status: "next",
    accent: "border-brand-500/40 bg-brand-500/15 text-brand-300",
    bullets: [
      "Set the client's hidden agenda, red lines and starting mood",
      "Define the contract, rate card and budget the Observer prices against",
      "Share a scenario with a link, or keep it private to your team",
    ],
  },
  {
    icon: Sparkles,
    title: "Scenarios on the go, with AI",
    body: "Describe a situation in one sentence and a scenario-writer agent builds the whole case file in seconds.",
    status: "planned",
    accent: "border-violet-500/40 bg-violet-500/15 text-violet-300",
    bullets: [
      "“My client wants a refund after a failed launch” becomes a full persona, agenda and rubric",
      "A critic agent checks it for fairness and for leaks before it goes live",
      "Remix any existing showdown: harder client, new stakeholder, different twist",
    ],
  },
  {
    icon: UserCircle,
    title: "User profiles",
    body: "Your history stops being anonymous. See your own report cards, replays and rubric trends in one place.",
    status: "planned",
    accent: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    bullets: [
      "Sessions tied to you, with private replays by default",
      "A skill radar for the five rubric skills, tracked over time",
      "Pick a role (account, delivery, engagement) to tailor the coaching",
    ],
  },
  {
    icon: Trophy,
    title: "Score that grows with you",
    body: "Every showdown earns XP. Margin protected, accounts retained and clean guardrail runs all count towards your score.",
    status: "planned",
    accent: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    bullets: [
      "XP from dollars saved, rubric scores and difficulty",
      "Bonuses for beating the Pro bot, and for streaks",
      "A running career total, so progress is visible and shareable",
    ],
  },
];

const MORE_IDEAS: Idea[] = [
  {
    icon: CalendarCheck,
    title: "Daily challenge",
    body: "One new showdown a day, the same for everyone, with a leaderboard that resets at midnight.",
    status: "exploring",
    accent: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    bullets: [],
  },
  {
    icon: Award,
    title: "Badges and achievements",
    body: "“Held the line” for refusing free work, “Escalation whisperer”, “Zero leaks”. Small wins worth showing off.",
    status: "exploring",
    accent: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    bullets: [],
  },
  {
    icon: Mic,
    title: "Voice mode",
    body: "Take the call out loud. Tone, pace and interruptions become part of the score, like a real call.",
    status: "exploring",
    accent: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    bullets: [],
  },
  {
    icon: Users,
    title: "Team arenas",
    body: "Run the same showdown across a team, then compare replays side by side in a coaching session.",
    status: "exploring",
    accent: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    bullets: [],
  },
  {
    icon: BarChart3,
    title: "Manager dashboard",
    body: "See which skills the team is weakest at, which promises leak the most margin, and who needs a coaching call.",
    status: "exploring",
    accent: "border-violet-500/40 bg-violet-500/15 text-violet-300",
    bullets: [],
  },
  {
    icon: Target,
    title: "Adaptive difficulty",
    body: "The Director studies your weak spots and picks a client, a twist and a stakeholder that target them.",
    status: "exploring",
    accent: "border-brand-500/40 bg-brand-500/15 text-brand-300",
    bullets: [],
  },
  {
    icon: Share2,
    title: "Annotated replays",
    body: "Comment on a moment in a replay, tag a teammate and turn the best (and worst) calls into shared lessons.",
    status: "exploring",
    accent: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    bullets: [],
  },
  {
    icon: Globe,
    title: "Industry packs and languages",
    body: "Beyond software services: agencies, consulting, support. Plus clients who negotiate in your language.",
    status: "exploring",
    accent: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    bullets: [],
  },
];

type Tier = {
  level: number;
  name: string;
  blurb: string;
  unlock: string;
  state: "done" | "current" | "locked";
  xp: string;
};

const LADDER: Tier[] = [
  { level: 1, name: "Warm-up", blurb: "A cooperative client and a clear path.", unlock: "Open to everyone", state: "done", xp: "0 XP" },
  { level: 2, name: "Intermediate", blurb: "Competing pressures and a hidden agenda.", unlock: "Finish any Warm-up with a Pro-level score", state: "current", xp: "500 XP" },
  { level: 3, name: "Hard", blurb: "High stakes, low patience and a twist.", unlock: "Clear 3 Intermediate showdowns", state: "locked", xp: "1,500 XP" },
  { level: 4, name: "Boss fights", blurb: "Multi-stakeholder calls where everything goes wrong at once.", unlock: "Clear every Hard showdown", state: "locked", xp: "3,500 XP" },
  { level: 5, name: "Legend", blurb: "Community-made and AI-generated gauntlets. No hints.", unlock: "Beat a Boss fight without a single guardrail hit", state: "locked", xp: "7,500 XP" },
];

const PHASES: { title: string; status: Status; items: string[] }[] = [
  { title: "Phase 1 · Make it yours", status: "next", items: ["Custom scenario builder", "Share scenarios by link", "Scenario validation by a critic agent"] },
  { title: "Phase 2 · Make it endless", status: "planned", items: ["AI scenario generator", "Remix existing showdowns", "Adaptive difficulty from your weak spots"] },
  { title: "Phase 3 · Make it personal", status: "planned", items: ["User profiles and private history", "XP, career score and badges", "Skill radar over time"] },
  { title: "Phase 4 · Make it a journey", status: "exploring", items: ["Unlockable level ladder", "Daily challenge and leaderboards", "Team arenas and manager dashboard"] },
];

function IdeaCard({ idea, large }: { idea: Idea; large?: boolean }) {
  const Icon = idea.icon;
  const s = STATUS[idea.status];
  return (
    <Card className={cn("flex flex-col p-5 transition-colors hover:border-ink-600", large && "p-6")}>
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex h-10 w-10 items-center justify-center rounded-lg border", idea.accent)}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <Badge tone={s.tone}>{s.label}</Badge>
      </div>
      <h3 className={cn("mt-4 font-semibold text-ink-100", large ? "text-lg" : "text-base")}>{idea.title}</h3>
      <p className="mt-1.5 text-sm text-ink-300">{idea.body}</p>
      {idea.bullets.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-ink-800 pt-4 text-sm text-ink-300">
          {idea.bullets.map((b) => (
            <li key={b} className="flex gap-2.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function LevelLadder() {
  return (
    <ol className="grid gap-3 md:grid-cols-5">
      {LADDER.map((t, i) => {
        const locked = t.state === "locked";
        return (
          <li
            key={t.level}
            className={cn(
              "relative flex flex-col rounded-xl border p-4",
              t.state === "done" && "border-emerald-500/40 bg-emerald-500/10",
              t.state === "current" && "border-brand-500/50 bg-brand-500/10 ring-1 ring-brand-500/30",
              locked && "border-ink-700 bg-ink-900/60",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Level {t.level}</span>
              {locked ? (
                <Lock className="h-4 w-4 text-ink-500" aria-label="Locked" />
              ) : t.state === "done" ? (
                <Check className="h-4 w-4 text-emerald-300" aria-label="Unlocked" />
              ) : (
                <Swords className="h-4 w-4 text-brand-300" aria-label="In progress" />
              )}
            </div>
            <h3 className={cn("mt-2 font-semibold", locked ? "text-ink-300" : "text-ink-100")}>{t.name}</h3>
            <p className="mt-1 text-sm text-ink-400">{t.blurb}</p>
            <div className="mt-auto pt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">{locked ? "To unlock" : "Unlocked by"}</div>
              <p className="mt-0.5 text-xs text-ink-300">{t.unlock}</p>
              <div className="mt-2 font-mono text-xs tabular-nums text-amber-300">{t.xp}</div>
            </div>
            {i < LADDER.length - 1 && (
              <span aria-hidden className="absolute -right-2.5 top-1/2 z-10 hidden h-px w-2 bg-ink-600 md:block" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** A static mock of what the profile and score could look like. Clearly labelled as a concept. */
function ProfileConcept() {
  const skills = [
    { label: "Holding scope", value: 82 },
    { label: "Empathy", value: 74 },
    { label: "Pricing the ask", value: 61 },
    { label: "Escalation", value: 48 },
    { label: "Clarity", value: 90 },
  ];
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-ink-700/60 px-5 py-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-ink-300">Profile concept</div>
        <Badge tone="amber">Mock-up</Badge>
      </div>
      <div className="p-5">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-violet-500 text-lg font-semibold text-on-accent">
            AM
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-ink-100">Alex Morgan</div>
            <div className="text-sm text-ink-400">Account manager · Level 2</div>
          </div>
          <div className="ml-auto text-right">
            <div className="text-2xl font-semibold tabular-nums text-amber-200">1,240</div>
            <div className="text-xs text-ink-400">career XP</div>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex justify-between text-xs text-ink-400">
            <span>Next level: Hard</span>
            <span className="font-mono text-ink-200">1,240 / 1,500 XP</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-ink-800" role="progressbar" aria-valuenow={83} aria-valuemin={0} aria-valuemax={100} aria-label="XP to next level">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-400" style={{ width: "83%" }} />
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          {skills.map((s) => (
            <div key={s.label} className="grid grid-cols-[110px_1fr_28px] items-center gap-3 text-xs">
              <span className="text-ink-300">{s.label}</span>
              <div className="h-1.5 overflow-hidden rounded-full bg-ink-800">
                <div className="h-full rounded-full bg-brand-500/80" style={{ width: `${s.value}%` }} />
              </div>
              <span className="text-right font-mono tabular-nums text-ink-400">{s.value}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-1.5">
          <Badge tone="green">Held the line ×4</Badge>
          <Badge tone="violet">Zero leaks</Badge>
          <Badge tone="amber">7-day streak</Badge>
        </div>
      </div>
    </Card>
  );
}

export default function RoadmapPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-4">
      <section className="relative mt-10 overflow-hidden rounded-3xl border border-brand-500/30 bg-gradient-to-br from-brand-500/15 via-ink-900 to-violet-500/15 px-6 py-12 sm:px-12 sm:py-16">
        <Badge tone="brand">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400" />
          Roadmap
        </Badge>
        <h1 className="mt-4 max-w-3xl text-balance text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
          From a three-minute call to a{" "}
          <span className="bg-gradient-to-r from-brand-300 via-brand-400 to-violet-400 bg-clip-text text-transparent">whole training career.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-300">
          ClientArena today is {SCENARIOS.length} hand-written showdowns. Here is where it goes next: scenarios you create, scenarios AI creates on the spot, a profile that
          remembers you, and levels you earn your way through.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/scenarios" className={buttonVariants({ size: "lg" })}>
            Play a showdown today
          </Link>
          <Link href="/how-it-works" className={buttonVariants({ size: "lg", variant: "secondary" })}>
            How it works now
          </Link>
        </div>
        <p className="mt-5 text-sm text-ink-400">Ideas, not promises. Order and scope will change as we learn what trainers and trainees need.</p>
      </section>

      <section className="mt-16">
        <div className="mb-6 max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">The big ideas</h2>
          <p className="mt-1.5 text-ink-400">Four changes that turn ClientArena from a demo into a place you come back to.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {HEADLINE_IDEAS.map((idea) => (
            <IdeaCard key={idea.title} idea={idea} large />
          ))}
        </div>
      </section>

      <section className="mt-20">
        <div className="mb-6 max-w-3xl">
          <Badge tone="amber">Progression</Badge>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Levels you unlock by getting better</h2>
          <p className="mt-1.5 text-ink-400">
            Today every showdown is open from the start. Soon, clearing a level unlocks the next, so the hardest clients are earned, not just clicked.
          </p>
        </div>
        <LevelLadder />
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-start">
          <div>
            <h3 className="text-lg font-semibold text-ink-100">How the score would work</h3>
            <p className="mt-1.5 text-sm text-ink-300">
              The numbers already exist. The deterministic engine prices every promise, so XP can be computed in plain code, with no AI judging how well you did.
            </p>
            <ul className="mt-4 space-y-3 text-sm text-ink-300">
              {[
                ["Margin protected", "Dollars you kept that a Rookie would have given away."],
                ["Account outcome", "Retained, at risk or lost, scaled by what the account was worth."],
                ["Rubric skills", "Your five-skill report card feeds the matching skill on your profile."],
                ["Difficulty multiplier", "Hard clients pay out more. So do runs where you hit no guardrail."],
                ["Beat the Pro", "A bonus when your bill comes in under the Pro bot’s."],
              ].map(([title, body]) => (
                <li key={title} className="flex gap-3">
                  <span className="mt-0.5 text-brand-400">●</span>
                  <span>
                    <b className="text-ink-100">{title}.</b> {body}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <ProfileConcept />
        </div>
      </section>

      <section className="mt-20">
        <div className="mb-6 max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">And a few more we’re excited about</h2>
          <p className="mt-1.5 text-ink-400">Smaller bets that make practice a habit, and make it useful for whole teams.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {MORE_IDEAS.map((idea) => (
            <IdeaCard key={idea.title} idea={idea} />
          ))}
        </div>
      </section>

      <section className="mt-20">
        <div className="mb-6 max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Rough order of play</h2>
          <p className="mt-1.5 text-ink-400">Each phase builds on the one before it. Custom scenarios come first because everything else needs content.</p>
        </div>
        <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PHASES.map((p, i) => {
            const s = STATUS[p.status];
            return (
              <li key={p.title} className="relative rounded-xl border border-ink-700 bg-ink-900/70 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink-800 text-xs font-semibold tabular-nums text-ink-200">{i + 1}</span>
                  <Badge tone={s.tone}>{s.label}</Badge>
                </div>
                <h3 className="mt-3 font-semibold text-ink-100">{p.title}</h3>
                <ul className="mt-3 space-y-1.5 text-sm text-ink-300">
                  {p.items.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-500" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mb-20 mt-20 rounded-3xl border border-ink-700 bg-ink-900/70 px-6 py-10 text-center sm:px-12">
        <h2 className="mx-auto max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">Got a difficult client we should add?</h2>
        <p className="mx-auto mt-2 max-w-xl text-ink-300">The best showdowns come from real conversations. Until the builder ships, take the ones we have for a spin.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/scenarios" className={buttonVariants({ size: "lg" })}>
            Start a showdown
          </Link>
          <Link href="/history" className={buttonVariants({ size: "lg", variant: "secondary" })}>
            Replay past sessions
          </Link>
        </div>
      </section>
    </div>
  );
}
