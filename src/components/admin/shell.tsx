import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/admin-nav";
import { LogoMark } from "@/components/site/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-50 border-b border-hairline bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-6 px-4 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5">
            <LogoMark className="h-6" />
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-ink-soft">
              Operations
            </span>
          </Link>

          <div className="flex items-center gap-1">
            <AdminNav />
            <ThemeToggle />
            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-sm px-3 text-sm text-ink-muted transition-colors hover:bg-surface-sunk hover:text-ink"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main data-clarity-mask="true" className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}

const DOT: Record<string, string> = {
  SUBMITTED: "bg-cargo",
  IN_REVIEW: "bg-teal",
  QUOTED: "bg-cleared",
  APPROVED: "bg-cleared",
  CANCELLED: "bg-flag",
  DRAFT: "bg-ink-faint",
  NEW: "bg-cargo",
  CONTACTED: "bg-teal",
  CONFIRMED: "bg-cleared",
  CLOSED: "bg-ink-faint",
};

/** A dot and a word: quiet in a dense table, and never colour alone. */
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-ink">
      <span aria-hidden className={`size-2 rounded-full ${DOT[status] ?? DOT.DRAFT}`} />
      {status.replace("_", " ")}
    </span>
  );
}
