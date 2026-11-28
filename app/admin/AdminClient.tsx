"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/primitives";

type Auth = "checking" | "out" | "in";

const errorOf = async (res: Response, fallback: string) => ((await res.json().catch(() => ({}))) as { error?: string }).error ?? fallback;

export function AdminClient() {
  const [auth, setAuth] = useState<Auth>("checking");
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/login", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ admin: boolean; enabled: boolean }>)
      .then((d) => {
        if (!alive) return;
        setEnabled(d.enabled);
        setAuth(d.admin ? "in" : "out");
      })
      .catch(() => alive && setAuth("out"));
    return () => {
      alive = false;
    };
  }, []);

  if (auth === "checking") {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (auth === "in") return <SignedIn onSignOut={() => setAuth("out")} />;
  return <Login enabled={enabled} />;
}

function Login({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      if (!res.ok) throw new Error(await errorOf(res, "Sign in failed"));
      router.push("/");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-6">
        <h1 className="text-xl font-semibold tracking-tight">Admin sign in</h1>
        <p className="mt-1 text-sm text-ink-400">Enter the admin token. You&apos;ll be taken to the home page, and History will show a delete button on every session.</p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <input
            type="password"
            autoComplete="off"
            autoFocus
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Admin token"
            disabled={!enabled}
            className="h-10 w-full rounded-lg border border-ink-700 bg-ink-950 px-3 text-sm text-ink-100 outline-none focus:border-brand-500"
          />
          <Button type="submit" className="w-full" disabled={busy || !token || !enabled}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        {!enabled && <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-200">ADMIN_TOKEN is not set on this deployment, so admin access is disabled.</p>}
        {error && <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 text-xs text-rose-200">{error}</p>}
      </Card>
    </div>
  );
}

/** Visiting /admin while already signed in: the only thing left to do here is sign out. */
function SignedIn({ onSignOut }: { onSignOut: () => void }) {
  const signOut = async () => {
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => undefined);
    onSignOut();
  };
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-6">
        <h1 className="text-xl font-semibold tracking-tight">You&apos;re signed in as admin</h1>
        <p className="mt-1 text-sm text-ink-400">Open History to delete sessions.</p>
        <div className="mt-4 flex gap-2">
          <Link href="/history" className={buttonVariants({ className: "flex-1" })}>
            Go to History
          </Link>
          <Button variant="secondary" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </Card>
    </div>
  );
}
