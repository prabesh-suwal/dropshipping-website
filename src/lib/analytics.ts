import { PRIVATE_PATHS } from "@/lib/seo/private-paths";

/** Microsoft Clarity project for droppershub.com. It is public: it sits in the page source. */
export const CLARITY_PROJECT_ID = "zsr8s52vk2";

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PATHS.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Clarity records only real visitors to the public site.
 *
 * - Host: anything but the production host (localhost, previews, the test
 *   browser) is ignored, so it cannot pollute the data.
 * - Path: never on pages that show a customer's own request, the tracking
 *   lookup or the admin console. Clarity has no documented way to stop once it
 *   is running, so the guard is "do not start", and those pages are also
 *   marked `data-clarity-mask` in case someone arrives by in-site navigation.
 */
export function shouldLoadClarity({
  host,
  hostname,
  pathname,
}: {
  host: string;
  hostname: string;
  pathname: string;
}): boolean {
  return hostname === host && !isPrivatePath(pathname);
}
