"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/admin", label: "Requests" },
  { href: "/admin/visits", label: "Visits" },
] as const;

/** "Visits" is its own section, so "Requests" is current everywhere else. */
export function AdminNav() {
  const pathname = usePathname();
  const inVisits = pathname.startsWith("/admin/visits");

  return (
    <nav aria-label="Sections" className="flex items-center gap-1">
      {LINKS.map((link) => {
        const active = link.href === "/admin/visits" ? inVisits : !inVisits;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-sm px-3 text-sm transition-colors",
              active ? "font-medium text-ink" : "text-ink-muted hover:bg-surface-sunk hover:text-ink",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
