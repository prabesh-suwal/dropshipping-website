"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Magnetic } from "@/components/motion/magnetic";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/#capabilities", label: "What we do" },
  { href: "/china-visits", label: "China visits" },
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

  const [open, setOpen] = useState(false);

  // Escape closes the menu, and so does growing past the breakpoint where the
  // inline nav takes over — otherwise it stays open, invisible, on resize.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => mq.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onChange);
    return () => {
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onChange);
    };
  }, [open]);

  // An open menu needs a solid bar behind it, even over the dark hero.
  const dark = overHero && !scrolled && !open;

  return (
    <header
      // Named so page transitions leave it standing still: a sliding header
      // would make people think the whole viewport moved.
      style={{ viewTransitionName: "site-header" }}
      className={cn(
        "sticky top-0 z-50 transition-colors duration-300",
        // The bar is in the flow, so over a hero it has to pull the hero up
        // behind it (its own height, h-16) or it just sits on the page colour.
        overHero && "-mb-16",
        dark
          ? "border-b border-transparent bg-transparent"
          : "border-b border-hairline bg-paper",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:gap-6 sm:px-6">
        <Logo onDark={dark} />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "relative whitespace-nowrap rounded-sm px-2 py-2 text-sm font-medium transition-colors lg:px-3",
                dark
                  ? "text-onband-muted hover:bg-onband/10 hover:text-onband"
                  : "text-ink-muted hover:bg-surface-sunk hover:text-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          {/* Below sm the bar has no room for it; it lives in the menu there. */}
          <ThemeToggle onDark={dark} className="hidden sm:grid" />
          <Magnetic strength={0.2}>
            {/* Neutral on purpose: the page's own call to action is the orange
                one, and two of them on one screen cancel each other out. */}
            <ButtonLink
              href="/quote"
              size="sm"
              variant="secondary"
              className={cn(
                dark && "border-onband/25 bg-onband/5 text-onband hover:border-onband/40 hover:bg-onband/10",
              )}
            >
              Request a quote
            </ButtonLink>
          </Magnetic>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          className={cn(
            "-mr-2 grid size-11 shrink-0 place-items-center rounded-sm transition-colors md:hidden",
            dark
              ? "text-onband hover:bg-onband/10"
              : "text-ink hover:bg-surface-sunk",
          )}
        >
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="border-t border-hairline bg-paper md:hidden"
        >
          <ul className="mx-auto max-w-[1320px] px-4 py-2 sm:px-6">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex h-12 items-center rounded-sm px-3 text-base font-medium text-ink transition-colors hover:bg-surface-sunk active:bg-surface-sunk"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mx-auto flex max-w-[1320px] items-center justify-between border-t border-hairline px-7 py-1 sm:hidden">
            <span className="text-sm text-ink-muted">Appearance</span>
            <ThemeToggle />
          </div>
        </nav>
      )}
    </header>
  );
}
