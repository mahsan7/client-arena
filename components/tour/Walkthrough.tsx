"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type TourStep = {
  /** Matches a `data-tour` attribute. Missing or hidden targets fall back to a centred card. */
  target?: string;
  /** Skip the step entirely when its target isn't visible, e.g. a control hidden on small screens. */
  optional?: boolean;
  title: string;
  body: ReactNode;
};

type Rect = { top: number; left: number; width: number; height: number };
type Layout = { step: number; rect: Rect | null; card: { w: number; h: number }; animate: boolean };

const EVENT = "ca:tour";
const GAP = 12;
const PAD = 6;

/** Mounted tours; base tours sit at the front. Only the last one auto-opens or answers the help button, so a page tour wins over the site tour. */
const mounted: string[] = [];
let openTour: string | null = null;

/** Reopens the most specific tour on the current screen. */
export function startTour() {
  window.dispatchEvent(new Event(EVENT));
}

const storageKey = (id: string) => `ca_tour_${id}`;

function seen(id: string) {
  try {
    return localStorage.getItem(storageKey(id)) === "done";
  } catch {
    return true;
  }
}

const seenListeners = new Set<() => void>();

function markSeen(id: string) {
  try {
    localStorage.setItem(storageKey(id), "done");
  } catch {
    /* storage unavailable */
  }
  seenListeners.forEach((l) => l());
}

function subscribeSeen(listener: () => void) {
  seenListeners.add(listener);
  return () => {
    seenListeners.delete(listener);
  };
}

/**
 * True once the tour has been completed or skipped (or can't be shown, e.g. storage is unavailable).
 * A first-time visitor gets `false` from the first render, so work that would run behind the tour can wait for it.
 */
export function useTourDone(id: string) {
  return useSyncExternalStore(
    subscribeSeen,
    () => seen(id),
    () => true,
  );
}

function findTarget(target?: string) {
  const el = target ? document.querySelector<HTMLElement>(`[data-tour="${target}"]`) : null;
  const r = el?.getBoundingClientRect();
  return el && r && r.width > 0 && r.height > 0 ? el : null;
}

function place(rect: Rect | null, card: { w: number; h: number }, vw: number, vh: number) {
  const clampX = (x: number) => Math.min(Math.max(x, GAP), vw - card.w - GAP);
  const clampY = (y: number) => Math.min(Math.max(y, GAP), vh - card.h - GAP);
  if (!rect) return { top: (vh - card.h) / 2, left: (vw - card.w) / 2 };
  const top = rect.top - PAD;
  const bottom = rect.top + rect.height + PAD;
  const left = rect.left - PAD;
  const right = rect.left + rect.width + PAD;
  if (bottom + GAP + card.h <= vh - GAP) return { top: bottom + GAP, left: clampX(rect.left) };
  if (top - GAP - card.h >= GAP) return { top: top - GAP - card.h, left: clampX(rect.left) };
  if (right + GAP + card.w <= vw - GAP) return { top: clampY(rect.top), left: right + GAP };
  if (left - GAP - card.w >= GAP) return { top: clampY(rect.top), left: left - GAP - card.w };
  return { top: vh - card.h - GAP, left: (vw - card.w) / 2 };
}

/** A short step-by-step tour that opens once per browser, and again whenever the help button is pressed. */
export function Walkthrough({
  id,
  steps,
  finish,
  base,
  invite,
}: {
  id: string;
  steps: TourStep[];
  finish?: { label: string; href: string };
  /** Yields to any other mounted tour, whatever the mount order. */
  base?: boolean;
  /** Offer the tour with a small corner card instead of dimming the page on first visit. */
  invite?: { title: string; body: string; cta: string };
}) {
  const [active, setActive] = useState(steps);
  const [step, setStep] = useState<number | null>(null);
  const [invited, setInvited] = useState(false);
  const [layout, setLayout] = useState<Layout | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (base) mounted.unshift(id);
    else mounted.push(id);
    const canOpen = () => mounted[mounted.length - 1] === id && (!openTour || openTour === id);
    const open = () => {
      if (!canOpen()) return;
      openTour = id;
      setInvited(false);
      setActive(steps.filter((s) => !s.optional || findTarget(s.target)));
      setStep(0);
    };
    // Give the page a moment to lay out so targets have their final position. An invite waits longer so the page gets attention first.
    const timer = setTimeout(
      () => {
        if (seen(id)) return;
        if (invite) {
          if (canOpen()) setInvited(true);
        } else open();
      },
      invite ? 4000 : 700,
    );
    window.addEventListener(EVENT, open);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(EVENT, open);
      mounted.splice(mounted.lastIndexOf(id), 1);
      if (openTour === id) openTour = null;
    };
  }, [id, base, steps, invite]);

  const close = useCallback(() => {
    markSeen(id);
    openTour = null;
    setStep(null);
    setLayout(null);
    setInvited(false);
  }, [id]);

  useEffect(() => {
    if (step === null) return;
    const el = findTarget(active[step].target);
    const first = el?.getBoundingClientRect();
    if (el && first && (first.top < 0 || first.bottom > window.innerHeight)) el.scrollIntoView({ block: "center" });

    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el?.getBoundingClientRect();
        const card = cardRef.current;
        // Animate only once a previous layout exists, so the first step doesn't fly in from the corner.
        setLayout((prev) => ({
          animate: prev !== null,
          step,
          rect: r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null,
          card: { w: card?.offsetWidth ?? 340, h: card?.offsetHeight ?? 200 },
        }));
      });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step, active]);

  // Keep showing the previous step's layout until the new one is measured, so the highlight and card glide between steps instead of resetting.
  const ready = step !== null && layout !== null;

  useEffect(() => {
    if (ready) {
      cardRef.current?.querySelector<HTMLElement>("[data-primary]")?.focus();
    }
  }, [ready, step]);

  useEffect(() => {
    if (step === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight" && step < active.length - 1) setStep(step + 1);
      else if (e.key === "ArrowLeft" && step > 0) setStep(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, active.length, close]);

  if (step === null) {
    if (!invited || !invite) return null;
    return (
      <div
        role="complementary"
        aria-label={invite.title}
        className="fixed bottom-4 right-4 z-[60] w-[min(300px,calc(100vw-32px))] rounded-xl border border-ink-700 bg-ink-900 p-4 shadow-2xl"
      >
        <h2 className="font-semibold text-ink-100">{invite.title}</h2>
        <p className="mt-1 text-sm text-ink-300">{invite.body}</p>
        <div className="mt-3 flex justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={close}>
            No thanks
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setInvited(false);
              window.dispatchEvent(new Event(EVENT));
            }}
          >
            {invite.cta}
          </Button>
        </div>
      </div>
    );
  }
  const current = active[step];
  const last = step === active.length - 1;
  const rect = ready ? layout.rect : null;
  const pos = ready ? place(rect, layout.card, window.innerWidth, window.innerHeight) : { top: 0, left: 0 };

  return (
    <div className="fixed inset-0 z-[60]">
      {rect ? (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-xl ring-2 ring-brand-400 transition-all duration-300"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.6)",
          }}
        />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-black/60" />
      )}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`tour-${id}-title`}
        className={cn(
          "absolute w-[min(340px,calc(100vw-24px))] rounded-xl border border-ink-700 bg-ink-900 p-4 shadow-2xl",
          ready && layout.animate && "transition-[top,left,opacity] duration-300",
          !ready && "opacity-0",
        )}
        style={pos}
      >
        <div className="flex items-center justify-between text-[11px] text-ink-400">
          <span>
            {step + 1} of {active.length}
          </span>
          <button type="button" onClick={close} className="cursor-pointer hover:text-ink-200">
            Skip tour
          </button>
        </div>
        <h2 id={`tour-${id}-title`} className="mt-2 font-semibold text-ink-100">
          {current.title}
        </h2>
        <p className="mt-1.5 text-sm text-ink-300">{current.body}</p>
        <div className="mt-4 flex items-center gap-1.5">
          {active.map((_, i) => (
            <span key={i} className={cn("h-1.5 rounded-full transition-all", i === step ? "w-4 bg-brand-400" : "w-1.5 bg-ink-700")} />
          ))}
          <div className="ml-auto flex gap-2">
            {step > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            {last && finish ? (
              <Link data-primary href={finish.href} onClick={close} className={buttonVariants({ size: "sm" })}>
                {finish.label}
              </Link>
            ) : (
              <Button data-primary size="sm" onClick={last ? close : () => setStep(step + 1)}>
                {last ? "Got it" : "Next"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
