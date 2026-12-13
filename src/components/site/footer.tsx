import Link from "next/link";
import { LogoMark } from "./logo";

const COLUMNS = [
  {
    heading: "Sourcing",
    links: [
      { href: "/quote", label: "Request a quote" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/track", label: "Track a request" },
    ],
  },
  {
    heading: "Coverage",
    links: [
      { href: "/how-it-works#sources", label: "Supported sources" },
      { href: "/how-it-works#shipping", label: "Shipping methods" },
      { href: "/how-it-works#inspection", label: "Quality inspection" },
    ],
  },
];

/**
 * No top margin: the footer butts straight against whatever precedes it, so a
 * dark closing section does not get a pale strip under it. Pages provide their
 * own breathing room with their own padding.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-surface">
      <div className="mx-auto max-w-[1320px] px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-12 md:flex-row md:justify-between">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5">
              <LogoMark className="size-5" />
              <span className="font-display text-base font-extrabold tracking-[-0.01em]">
                Droppers<span className="font-semibold text-ink-muted">hub</span>
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              Sourcing, inspection and freight from China, handled end to end and quoted line by
              line.
            </p>
          </div>

          <div className="flex gap-12 sm:gap-20">
            {COLUMNS.map((column) => (
              <div key={column.heading}>
                <h2 className="eyebrow">{column.heading}</h2>
                <ul className="mt-2">
                  {column.links.map((link) => (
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
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-faint">
            © Droppershub · Guangzhou — worldwide
          </p>
          <p className="max-w-lg text-xs leading-relaxed text-ink-faint">
            Freight charges, duties and transit times depend on destination, weight, dimensions and
            applicable regulations. Every quote states its assumptions and what it excludes.
          </p>
        </div>
      </div>
    </footer>
  );
}
