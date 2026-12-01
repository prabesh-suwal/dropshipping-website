import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";

const LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/track", label: "Track a request" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-4 sm:gap-6 sm:px-8">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-[6px] px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-sunk hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* On phones the quote CTA is the only action worth the width —
            tracking stays reachable from the footer and /track. */}
        <ButtonLink href="/quote" size="sm">
          Request a quote
        </ButtonLink>
      </div>
    </header>
  );
}
