import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import { LogoMark } from "@/components/site/logo";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-50 border-b border-hairline bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link href="/admin" className="flex items-center gap-2.5">
            <LogoMark className="size-[18px]" />
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.18em] text-ink-soft">
              Operations
            </span>
          </Link>

          <form action={signOut}>
            <button
              type="submit"
              className="rounded-[5px] px-2.5 py-1.5 text-[0.8125rem] text-ink-muted transition-colors hover:bg-surface-sunk hover:text-ink"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 py-10 sm:px-8">{children}</main>
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  SUBMITTED: "bg-cargo-wash text-cargo-deep",
  IN_REVIEW: "bg-cargo-wash text-cargo-deep",
  QUOTED: "bg-cleared-wash text-cleared",
  APPROVED: "bg-cleared-wash text-cleared",
  CANCELLED: "bg-flag-wash text-flag",
  DRAFT: "bg-surface-sunk text-ink-faint",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-[3px] font-mono text-[0.5625rem] uppercase tracking-[0.14em] ${
        STATUS_STYLES[status] ?? STATUS_STYLES.DRAFT
      }`}
    >
      {status.replace("_", " ")}
    </span>
  );
}
