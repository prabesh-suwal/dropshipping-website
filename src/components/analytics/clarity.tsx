"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { CLARITY_PROJECT_ID, shouldLoadClarity } from "@/lib/analytics";

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

/**
 * Microsoft Clarity (session recordings and heatmaps), loaded once, after the
 * page is interactive, and only where `shouldLoadClarity` allows. `host` is the
 * production hostname, passed from the server because a client component
 * cannot read the server-side SITE_URL.
 *
 * Cookies: for visitors in the EEA, UK and Switzerland, Clarity needs a
 * consent signal (`clarity("consentv2", ...)`). With none, it runs in its
 * no-consent mode: limited tracking and no cookies.
 */
export function Clarity({ host }: { host: string }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!shouldLoadClarity({ host, hostname: window.location.hostname, pathname })) return;
    if (document.getElementById("clarity-script")) return;

    // Microsoft's standard loader: a queueing stub, then the tag itself.
    const w = window;
    w.clarity =
      w.clarity ||
      function clarity() {
        // eslint-disable-next-line prefer-rest-params
        (w.clarity!.q = w.clarity!.q || []).push(arguments);
      };
    const script = document.createElement("script");
    script.id = "clarity-script";
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
    document.head.appendChild(script);
  }, [host, pathname]);

  return null;
}
