import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import { LogoMark } from "@/components/site/logo";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-50 border-b border-hairline bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-6 px-4 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5">
            <LogoMark className="size-[18px]" />
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-ink-soft">
              Operations
            </span>
          </Link>

          <form action={signOut}>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center rounded-sm px-3 text-sm text-ink-muted transition-colors hover:bg-surface-sunk hover:text-ink"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6">{children}</main>
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  SUBMITTED: "bg-ink text-paper",
  IN_REVIEW: "bg-surface-sunk text-ink",
  QUOTED: "bg-cleared-wash text-cleared",
  APPROVED: "bg-cleared-wash text-cleared",
  CANCELLED: "bg-flag-wash text-flag",
  DRAFT: "bg-surface-sunk text-ink-faint",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-[3px] font-mono text-xs uppercase tracking-[0.14em] ${
        STATUS_STYLES[status] ?? STATUS_STYLES.DRAFT
      }`}
    >
      {status.replace("_", " ")}
    </span>
  );
}
