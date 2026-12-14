import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { LogoMark } from "@/components/site/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { isAdminConfigured, isSignedIn } from "@/lib/admin-auth";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  if (await isSignedIn()) redirect("/admin");

  return (
    <main data-clarity-mask="true" className="relative grid min-h-dvh place-items-center px-2.5 py-16">
      <ThemeToggle className="absolute right-3 top-3" />
      <div className="w-full max-w-sm">
        <LogoMark className="h-10" />
        <h1 className="display mt-6 text-3xl">Operations console</h1>
        <p className="mt-2 text-base text-ink-muted">
          Incoming sourcing requests and quotations.
        </p>

        {isAdminConfigured() ? (
          <LoginForm />
        ) : (
          <p className="mt-8 rounded-sm border border-flag/30 bg-flag-wash px-4 py-3.5 text-sm leading-relaxed text-flag">
            Admin access is not configured. Set <code className="font-mono">ADMIN_PASSWORD</code>{" "}
            and <code className="font-mono">ADMIN_SESSION_SECRET</code> in the environment, then
            restart.
          </p>
        )}
      </div>
    </main>
  );
}
