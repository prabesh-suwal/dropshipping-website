/**
 * Per-customer or operational routes. Each also sets `noindex` in its own
 * metadata. robots.txt disallows them and analytics stays off them.
 */
export const PRIVATE_PATHS = ["/admin", "/api/", "/quote/", "/track", "/china-visits/enquire/"];
