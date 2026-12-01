import { describe, expect, it } from "vitest";
import { looksLikeUrl, parseProductLink } from "./parse-link";

describe("parseProductLink — marketplace detection", () => {
  const cases: Array<[string, string, string | null]> = [
    ["https://detail.1688.com/offer/681234567890.html", "1688", "681234567890"],
    ["https://m.1688.com/offer/612345678901.html", "1688", "612345678901"],
    ["https://item.taobao.com/item.htm?id=654321987654", "taobao", "654321987654"],
    ["https://detail.tmall.com/item.htm?id=712345678901&skuId=99", "tmall", "712345678901"],
    [
      "https://www.alibaba.com/product-detail/Wireless-Headphones_1600987654321.html",
      "alibaba",
      "1600987654321",
    ],
    ["https://www.aliexpress.com/item/1005006123456789.html", "aliexpress", "1005006123456789"],
    ["https://item.jd.com/100012345678.html", "jd", "100012345678"],
    ["https://mobile.yangkeduo.com/goods.html?goods_id=449988776655", "pinduoduo", "449988776655"],
  ];

  it.each(cases)("reads %s as %s / %s", (input, marketplace, itemId) => {
    const result = parseProductLink(input);
    expect(result.valid).toBe(true);
    expect(result.marketplace).toBe(marketplace);
    expect(result.itemId).toBe(itemId);
  });

  it("accepts a bare host the way buyers actually paste it", () => {
    const result = parseProductLink("detail.1688.com/offer/681234567890.html");
    expect(result.valid).toBe(true);
    expect(result.marketplace).toBe("1688");
    expect(result.url).toBe("https://detail.1688.com/offer/681234567890.html");
  });

  it("strips www from the reported host", () => {
    expect(parseProductLink("https://www.aliexpress.com/item/1005006123456789.html").host).toBe(
      "aliexpress.com",
    );
  });

  it("falls back to 'other' for an unrecognised but valid shop", () => {
    const result = parseProductLink("https://shop.example.com/products/widget");
    expect(result.valid).toBe(true);
    expect(result.marketplace).toBe("other");
    expect(result.itemId).toBeNull();
  });
});

describe("parseProductLink — share links", () => {
  it("identifies the marketplace but not the item", () => {
    const result = parseProductLink("https://e.tb.cn/h.5Xq8abc");
    expect(result.valid).toBe(true);
    expect(result.marketplace).toBe("taobao");
    expect(result.shareLink).toBe(true);
    expect(result.itemId).toBeNull();
  });
});

describe("parseProductLink — malformed input", () => {
  it.each([
    ["", "empty string"],
    ["   ", "whitespace"],
    ["just some words", "prose"],
    ["localhost", "no dot in host"],
    ["javascript:alert(1)", "non-http scheme"],
    ["ftp://files.example.com/a.zip", "unsupported scheme"],
  ])("rejects %j (%s)", (input) => {
    const result = parseProductLink(input);
    expect(result.valid).toBe(false);
    expect(result.url).toBeNull();
    expect(result.itemId).toBeNull();
  });

  it("does not invent an item id from a non-numeric query value", () => {
    expect(parseProductLink("https://item.taobao.com/item.htm?id=abc").itemId).toBeNull();
  });

  it("ignores an id that is too short to be real", () => {
    expect(parseProductLink("https://item.taobao.com/item.htm?id=12").itemId).toBeNull();
  });

  it("preserves the raw input for display", () => {
    expect(parseProductLink("  not a url  ").raw).toBe("not a url");
  });
});

describe("looksLikeUrl", () => {
  it.each(["https://detail.1688.com/offer/1.html", "item.taobao.com/x", "example.co.uk"])(
    "accepts %s",
    (input) => expect(looksLikeUrl(input)).toBe(true),
  );

  it.each(["", "   ", "blue cotton tote bags", "1688"])("rejects %j", (input) =>
    expect(looksLikeUrl(input)).toBe(false),
  );
});
