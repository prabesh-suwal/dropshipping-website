"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Magnetic } from "@/components/motion/magnetic";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { Logo } from "./logo";

const LINKS = [
  { href: "/#capabilities", label: "What we do" },
  { href: "/#network", label: "Network" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/track", label: "Track" },
];

/**
 * `overHero` lets the header sit transparent on top of a dark hero and then
 * take on a solid background once the hero has scrolled past. Pages without a
 * dark hero just pass nothing and get the solid treatment from the start.
 */
export function SiteHeader({ overHero = false }: { overHero?: boolean }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!overHero) return;

    // Flip a little before the hero ends so the bar is already solid by the
    // time light content slides underneath it.
    const onScroll = () => setScrolled(window.scrollY > 120);
    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overHero]);

  const dark = overHero && !scrolled;

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-colors duration-300",
        dark
          ? "border-b border-transparent bg-transparent"
          : "border-b border-hairline bg-paper/85 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-4 sm:gap-6 sm:px-8">
        <Logo onDark={dark} />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "relative rounded-[6px] px-3 py-2 text-sm font-medium transition-colors",
                dark
                  ? "text-onabyss-muted hover:bg-white/10 hover:text-onabyss"
                  : "text-ink-muted hover:bg-surface-sunk hover:text-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Magnetic strength={0.2}>
          <ButtonLink href="/quote" size="sm">
            Request a quote
          </ButtonLink>
        </Magnetic>
      </div>
    </header>
  );
}
