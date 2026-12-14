import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { ButtonLink } from "@/components/ui/button";

// Next adds `noindex` to every not-found response; the title is ours to set.
export const metadata: Metadata = {
  title: "Page not found",
};

const WHERE_TO = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/quote", label: "Request a quote" },
  { href: "/track", label: "Track a request" },
  { href: "/china-visits", label: "China visits" },
] as const;

export default function NotFound() {
  return (
    <>
      <SiteHeader />

      <main className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-lg">
          <p className="eyebrow">404</p>
          <h1 className="display mt-4 text-3xl sm:text-4xl">That page isn&rsquo;t here.</h1>
          <p className="mt-5 text-base leading-relaxed text-ink-muted">
            The link may be old or mistyped. Start again from the home page, or go straight to
            what you were looking for.
          </p>

          <div className="mt-8">
            <ButtonLink href="/" size="lg">
              Back to the home page
            </ButtonLink>
          </div>

          <ul className="mt-12 border-t border-hairline pt-6">
            {WHERE_TO.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center text-sm text-ink-muted transition-colors hover:text-ink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
