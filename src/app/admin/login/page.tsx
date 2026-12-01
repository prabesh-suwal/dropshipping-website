import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { LogoMark } from "@/components/site/logo";
import { isAdminConfigured, isSignedIn } from "@/lib/admin-auth";

// Reads cookies and the database per request, so there is nothing to
// prerender. Opt out of the cacheComponents prerender pass explicitly.
export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  if (await isSignedIn()) redirect("/admin");

  return (
    <main className="grid min-h-dvh place-items-center px-5 py-16">
      <div className="w-full max-w-sm">
        <LogoMark className="size-7" />
        <h1 className="display mt-6 text-[1.75rem]">Operations console</h1>
        <p className="mt-2 text-[0.9375rem] text-ink-muted">
          Incoming sourcing requests and quotations.
        </p>

        {isAdminConfigured() ? (
          <LoginForm />
        ) : (
          <p className="mt-8 rounded-[7px] border border-flag/30 bg-flag-wash px-4 py-3.5 text-[0.875rem] leading-relaxed text-flag">
            Admin access is not configured. Set <code className="font-mono">ADMIN_PASSWORD</code>{" "}
            and <code className="font-mono">ADMIN_SESSION_SECRET</code> in the environment, then
            restart.
          </p>
        )}
      </div>
    </main>
  );
}
