"use client";

import { useEffect, useState } from "react";

/** Whether this browser holds a valid admin session cookie. `null` while checking. */
export function useAdmin(): boolean | null {
  const [admin, setAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/admin/login", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ admin: boolean }>)
      .then((d) => alive && setAdmin(d.admin))
      .catch(() => alive && setAdmin(false));
    return () => {
      alive = false;
    };
  }, []);
  return admin;
}
