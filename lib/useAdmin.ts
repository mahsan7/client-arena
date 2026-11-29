"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Whether this browser holds a valid admin session cookie. `null` while checking.
 * Re-checks on every route change so persistent UI (the header) reflects sign in / sign out without a reload.
 */
export function useAdmin(): boolean | null {
  const [admin, setAdmin] = useState<boolean | null>(null);
  const pathname = usePathname();
  useEffect(() => {
    let alive = true;
    fetch("/api/admin/login", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ admin: boolean }>)
      .then((d) => alive && setAdmin(d.admin))
      .catch(() => alive && setAdmin(false));
    return () => {
      alive = false;
    };
  }, [pathname]);
  return admin;
}
