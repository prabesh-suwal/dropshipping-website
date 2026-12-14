export const SITE_NAME = "Droppershub";

export const DEFAULT_TITLE = "Droppershub — Source anything from China, delivered worldwide";

export const DEFAULT_DESCRIPTION =
  "Paste a product link, photo or video. We find the supplier, negotiate, inspect the goods and ship them to your door with one itemised quote.";

const DEFAULT_SITE_URL = "https://droppershub.com";

/** Validates SITE_URL and reduces it to an origin. Throws so a typo fails the build, not the canonicals. */
export function resolveSiteUrl(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return DEFAULT_SITE_URL;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`SITE_URL is not a valid URL: "${value}"`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`SITE_URL must start with http:// or https://: "${value}"`);
  }
  return url.origin;
}

/** The public origin, read at build time. */
export const SITE_URL = resolveSiteUrl(process.env.SITE_URL);

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
