"use client";

import Link from "next/link";
import { useAdmin } from "@/lib/useAdmin";

/** Header link to the Credits page. Rendered only for signed-in admins. */
export function CreditsLink() {
  const admin = useAdmin();
  if (!admin) return null;
  return (
    <Link href="/credits" className="rounded-md px-2 py-1.5 text-[13px] text-ink-300 hover:bg-ink-800 hover:text-ink-100 sm:px-2.5 sm:text-sm">
      Credits
    </Link>
  );
}
