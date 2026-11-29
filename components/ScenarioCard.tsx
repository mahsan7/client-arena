import Link from "next/link";
import { Avatar, Badge } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { cn, usd } from "@/lib/utils";
import type { Scenario } from "@/lib/types";

export function ScenarioCard({ scenario: s }: { scenario: Scenario }) {
  return (
    <div className="group flex flex-col rounded-2xl border border-ink-700 bg-ink-900/70 p-5 transition-colors hover:border-ink-600">
      <div className="flex items-center gap-3">
        <Avatar initials={s.client.initials} color={s.client.color} size={44} />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{s.client.name}</div>
          <div className="truncate text-xs text-ink-400">{s.client.role}</div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Badge tone="violet">{s.category}</Badge>
        <span className="flex gap-0.5" title={`Difficulty ${s.difficulty}/3`}>
          {[1, 2, 3].map((d) => (
            <span key={d} className={cn("h-1.5 w-4 rounded-full", d <= s.difficulty ? "bg-brand-500" : "bg-ink-700")} />
          ))}
        </span>
      </div>
      <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
      <p className="mt-1 flex-1 text-sm text-ink-300">{s.tagline}</p>
      <div className="mt-4 flex items-baseline justify-between border-t border-ink-800 pt-3">
        <span className="text-xs text-ink-400">Account value</span>
        <span className="font-semibold text-ink-100">{usd(s.accountValue)}/yr</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link href={`/play/${s.id}`} className={cn(buttonVariants({ size: "sm" }), "col-span-2")}>
          Play
        </Link>
        <Link href={`/play/${s.id}?mode=watch-rookie`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
          Watch Rookie
        </Link>
        <Link href={`/play/${s.id}?mode=watch-pro`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
          Watch Pro
        </Link>
      </div>
    </div>
  );
}
