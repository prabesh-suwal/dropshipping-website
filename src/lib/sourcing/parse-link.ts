/**
 * Recognises a pasted product URL and pulls out what we can tell about it
 * without touching the network. Pure: no fetch, no side effects.
 *
 * This powers the live "source recognised" line on the homepage — the moment a buyer pastes a
 * link, we echo back the marketplace we recognised and the item reference we
 * extracted. It is the first promise the product makes, so it is tested hard.
 */

export const MARKETPLACES = [
  "1688",
  "taobao",
  "tmall",
  "alibaba",
  "aliexpress",
  "jd",
  "pinduoduo",
  "other",
] as const;

export type Marketplace = (typeof MARKETPLACES)[number];

export const MARKETPLACE_LABELS: Record<Marketplace, string> = {
  "1688": "1688",
  taobao: "Taobao",
  tmall: "Tmall",
  alibaba: "Alibaba",
  aliexpress: "AliExpress",
  jd: "JD.com",
  pinduoduo: "Pinduoduo",
  other: "Other source",
};

export interface ParsedLink {
  /** True when the input parsed as a URL we can work with. */
  valid: boolean;
  /** The text exactly as the user supplied it, trimmed. */
  raw: string;
  /** Canonical absolute URL, or null when the input was not a URL. */
  url: string | null;
  /** Hostname with any leading `www.` removed. */
  host: string | null;
  marketplace: Marketplace;
  marketplaceLabel: string;
  /** Marketplace item/offer id when the URL shape exposes one. */
  itemId: string | null;
  /**
   * True for mobile share URLs (e.g. e.tb.cn/h.abc) which identify the
   * marketplace but hide the item id behind a redirect we do not follow.
   */
  shareLink: boolean;
}

/** Host suffix → marketplace. Order matters: longest/most specific first. */
const HOST_RULES: ReadonlyArray<readonly [string, Marketplace]> = [
  ["1688.com", "1688"],
  ["tmall.com", "tmall"],
  ["tmall.hk", "tmall"],
  ["taobao.com", "taobao"],
  ["tb.cn", "taobao"],
  ["aliexpress.com", "aliexpress"],
  ["aliexpress.us", "aliexpress"],
  ["alibaba.com", "alibaba"],
  ["jd.com", "jd"],
  ["jd.hk", "jd"],
  ["yangkeduo.com", "pinduoduo"],
  ["pinduoduo.com", "pinduoduo"],
];

/** Share-link hosts: marketplace is knowable, item id is not. */
const SHARE_HOSTS = new Set(["tb.cn", "e.tb.cn", "m.tb.cn", "qr.1688.com", "u.jd.com"]);

/** Query parameters that commonly carry the item id. */
const ID_PARAMS = ["id", "goods_id", "offerId", "productId", "itemId", "sku_id", "wareId"];

const DIGITS_ONLY = /^\d{4,24}$/;

function toUrl(input: string): URL | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Accept bare hosts the way a buyer actually pastes them.
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  // A hostname with no dot is not a real public host.
  if (!url.hostname.includes(".")) return null;

  return url;
}

function marketplaceFor(hostname: string): Marketplace {
  for (const [suffix, marketplace] of HOST_RULES) {
    if (hostname === suffix || hostname.endsWith(`.${suffix}`)) return marketplace;
  }
  return "other";
}

function idFromQuery(url: URL): string | null {
  for (const param of ID_PARAMS) {
    const value = url.searchParams.get(param);
    if (value && DIGITS_ONLY.test(value)) return value;
  }
  return null;
}

function idFromPath(url: URL, marketplace: Marketplace): string | null {
  const path = url.pathname;

  switch (marketplace) {
    case "1688": {
      // detail.1688.com/offer/681234567890.html
      const match = path.match(/\/offer\/(\d{6,20})\.html/);
      return match?.[1] ?? null;
    }
    case "alibaba": {
      // /product-detail/Product-Name_1600987654321.html
      const match = path.match(/_(\d{8,20})\.html/);
      return match?.[1] ?? null;
    }
    case "aliexpress": {
      // /item/1005006123456789.html
      const match = path.match(/\/item\/(?:[^/]*?-)?(\d{8,20})\.html/);
      return match?.[1] ?? null;
    }
    case "jd": {
      // item.jd.com/100012345678.html
      const match = path.match(/\/(\d{6,20})\.html/);
      return match?.[1] ?? null;
    }
    default:
      return null;
  }
}

export function parseProductLink(input: string): ParsedLink {
  const raw = input.trim();
  const url = toUrl(raw);

  if (!url) {
    return {
      valid: false,
      raw,
      url: null,
      host: null,
      marketplace: "other",
      marketplaceLabel: MARKETPLACE_LABELS.other,
      itemId: null,
      shareLink: false,
    };
  }

  const host = url.hostname.replace(/^www\./, "");
  const marketplace = marketplaceFor(host);
  const shareLink = SHARE_HOSTS.has(host);
  const itemId = shareLink ? null : (idFromQuery(url) ?? idFromPath(url, marketplace));

  return {
    valid: true,
    raw,
    url: url.toString(),
    host,
    marketplace,
    marketplaceLabel: MARKETPLACE_LABELS[marketplace],
    itemId,
    shareLink,
  };
}

/** True when the text looks like the user meant to paste a URL at all. */
export function looksLikeUrl(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) || /^[\w-]+(\.[\w-]+)+/.test(trimmed);
}
