import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Swords } from "lucide-react";
import { CreditsLink } from "@/components/CreditsLink";
import { HealthDot, StatusBanner } from "@/components/HealthDot";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SiteTour, TourButton } from "@/components/tour/tours";
import { themeInitScript } from "@/lib/themeScript";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClientArena — Difficult Client Dojo",
  description:
    "A flight simulator for client conversations. Negotiate with an AI client who has hidden goals while seven agents direct, coach, referee and score you.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6fa" },
    { media: "(prefers-color-scheme: dark)", color: "#07080d" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        <header className="sticky top-0 z-40 border-b border-ink-800/80 bg-ink-950/80 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 sm:gap-6 sm:px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-500 text-on-accent">
                <Swords className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <span className="hidden min-[420px]:inline">
                Client<span className="text-brand-400">Arena</span>
              </span>
              <span className="hidden text-xs font-normal text-ink-400 sm:inline">Difficult Client Dojo</span>
            </Link>
            <nav className="flex items-center gap-0.5 whitespace-nowrap text-[13px] sm:gap-1 sm:text-sm">
              <Link href="/scenarios" data-tour="nav-showdowns" className="rounded-md px-2 py-1.5 text-ink-300 sm:px-2.5 hover:bg-ink-800 hover:text-ink-100">
                Showdowns
              </Link>
              <Link href="/agents" className="rounded-md px-2 py-1.5 text-ink-300 sm:px-2.5 hover:bg-ink-800 hover:text-ink-100">
                Agents
              </Link>
              <Link href="/history" data-tour="nav-history" className="rounded-md px-2 py-1.5 text-ink-300 sm:px-2.5 hover:bg-ink-800 hover:text-ink-100">
                History
              </Link>
              <Link href="/how-it-works" data-tour="nav-how" className="rounded-md px-2 py-1.5 text-ink-300 sm:px-2.5 hover:bg-ink-800 hover:text-ink-100">
                How it works
              </Link>
              <Link href="/roadmap" className="hidden rounded-md px-2 py-1.5 text-ink-300 hover:bg-ink-800 hover:text-ink-100 sm:block sm:px-2.5">
                Roadmap
              </Link>
            </nav>
            <div className="ml-auto flex items-center gap-2 sm:gap-4">
              <HealthDot />
              <TourButton />
              <ThemeToggle />
              <CreditsLink />
            </div>
          </div>
          <StatusBanner />
        </header>
        <main>{children}</main>
        <footer className="mx-auto max-w-[1600px] px-4 py-8 text-xs text-ink-400">
          ClientArena · SSI Agent-A-Thon 2026 · All companies, people and data are made up. Sessions are public: don&apos;t enter real client information.
        </footer>
        <SiteTour />
      </body>
    </html>
  );
}
