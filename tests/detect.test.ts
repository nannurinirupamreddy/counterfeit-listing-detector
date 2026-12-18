import { describe, it, expect } from "vitest";
import { scoreListing, scoreAccount, LISTING_THRESHOLD } from "../lib/detect";
import { captureEvidence, verifyEvidence, withEvidence } from "../lib/evidence";
import { lookalikeOf, normalize, levenshtein } from "../lib/text";
import { parseCsv, listingsFromCsv, accountsFromCsv, listingsToCsv } from "../lib/csv";
import { evaluate } from "../eval/metrics";
import { brands } from "../fixtures/data";
import { POST } from "../app/api/scan/route";
import type { BrandProfile, Listing, Account } from "../lib/types";

const brand: BrandProfile = { name: "Acme", products: { "Rocket Skates": 200 }, officialHandles: ["acme"], authorizedSellers: ["Acme Store"] };
const listing = (o: Partial<Listing> = {}): Listing => ({ id: "x", url: "", title: "Acme Rocket Skates", price: 200, product: "Rocket Skates", seller: "bob", sellerAgeDays: 900, sellerRatings: 300, condition: "new", description: "", ...o });
const account = (o: Partial<Account> = {}): Account => ({ id: "a", handle: "someone", displayName: "Someone", verified: false, followers: 10, bio: "", ...o });
const keys = (r: { signals: { key: string }[] }) => r.signals.map((s) => s.key);

describe("text helpers", () => {
  it("undoes look-alike characters and measures edits", () => {
    expect(normalize("Aure1ia")).toBe("aurelia");
    expect(levenshtein("kestrall", "kestrel")).toBe(2);
    expect(lookalikeOf("Acrne", "Acme")).toBe(true);
    expect(lookalikeOf("ACME", "Acme")).toBe(false);
    expect(lookalikeOf("Apex", "Acme")).toBe(false);
  });
});

describe("listings", () => {
  it("leaves a normal full-price listing alone", () => {
    const r = scoreListing(listing(), brand);
    expect(r.flagged).toBe(false);
    expect(r.signals).toEqual([]);
  });
  it("never flags an authorized seller, even at a deep discount", () => {
    const r = scoreListing(listing({ seller: "acme store", price: 20, title: "Acme Rocket Skates replica" }), brand);
    expect(r.flagged).toBe(false);
    expect(keys(r)).toEqual(["authorized"]);
  });
  it("flags a look-alike brand spelling on its own", () => {
    const r = scoreListing(listing({ title: "Acrne Rocket Skates" }), brand);
    expect(keys(r)).toContain("lookalike");
    expect(r.flagged).toBe(true);
  });
  it("flags counterfeit wording on its own", () => {
    expect(scoreListing(listing({ description: "1:1 mirror quality" }), brand).flagged).toBe(true);
  });
  it("weighs price by condition: cheap new is suspicious, cheap used is normal", () => {
    expect(scoreListing(listing({ price: 60 }), brand).flagged).toBe(true);
    const half = scoreListing(listing({ price: 100 }), brand);
    expect(half.score).toBe(1.5);
    expect(half.flagged).toBe(false);
    expect(scoreListing(listing({ price: 60, condition: "used" }), brand).signals).toEqual([]);
    expect(keys(scoreListing(listing({ price: 30, condition: "used" }), brand))).toContain("price");
  });
  it("ignores price when the listing does not claim a known product", () => {
    expect(scoreListing(listing({ product: null, price: 5, title: "Laces for Acme Rocket Skates" }), brand).signals).toEqual([]);
  });
  it("adds up weaker signals: new seller, bulk, factory shipping, authenticity claim", () => {
    const r = scoreListing(listing({ sellerAgeDays: 3, sellerRatings: 0, description: "Genuine. Wholesale 50 pieces, ships from factory." }), brand);
    expect(keys(r)).toEqual(expect.arrayContaining(["new_seller", "bulk", "ships_from_factory", "auth_claim"]));
    expect(r.score).toBe(5);
    expect(scoreListing(listing({ sellerAgeDays: 3, sellerRatings: 0 }), brand).flagged).toBe(false);
  });
  it("calls a seller new only if the account is young AND has few ratings", () => {
    expect(keys(scoreListing(listing({ sellerAgeDays: 5, sellerRatings: 500 }), brand))).not.toContain("new_seller");
    expect(keys(scoreListing(listing({ sellerAgeDays: 900, sellerRatings: 0 }), brand))).not.toContain("new_seller");
    expect(keys(scoreListing(listing({ sellerAgeDays: 5, sellerRatings: 0 }), brand))).toContain("new_seller");
  });
  it("flags at exactly the threshold", () => {
    expect(scoreListing(listing({ price: 79 }), brand).score).toBe(LISTING_THRESHOLD);
    expect(scoreListing(listing({ price: 79 }), brand).flagged).toBe(true);
  });
});

describe("accounts", () => {
  it("skips official and authorized accounts", () => {
    expect(scoreAccount(account({ handle: "@ACME" }), brand).flagged).toBe(false);
    expect(keys(scoreAccount(account({ handle: "acme" }), brand))).toEqual(["official"]);
    expect(keys(scoreAccount(account({ handle: "acme store" }), brand))).toEqual(["authorized"]);
  });
  it("flags an unverified 'support' account that asks for DMs", () => {
    const r = scoreAccount(account({ handle: "acme_support", displayName: "Acme", bio: "DM your order number" }), brand);
    expect(keys(r)).toEqual(expect.arrayContaining(["brand_in_handle", "impersonation_words", "unverified", "same_display_name", "asks_for_action"]));
    expect(r.flagged).toBe(true);
  });
  it("catches character swaps in handles", () => {
    const r = scoreAccount(account({ handle: "4cme" }), brand);
    expect(keys(r)).toContain("lookalike");
    expect(r.flagged).toBe(true);
  });
  it("lets a clear fan disclaimer outweigh shop-like wording", () => {
    const r = scoreAccount(account({ handle: "acme_shop_fans", bio: "Fan page. Not affiliated." }), brand);
    expect(keys(r)).toContain("disclaimer");
    expect(r.score).toBe(2);
    expect(r.flagged).toBe(false);
  });
  it("does not flag fan accounts, unrelated near-names, or names without the brand", () => {
    expect(scoreAccount(account({ handle: "acme_fans", bio: "Not affiliated" }), brand).flagged).toBe(false);
    expect(scoreAccount(account({ handle: "acne_care" }), brand).signals).toEqual([]);
    expect(scoreAccount(account({ handle: "roadrunner" }), brand).signals).toEqual([]);
  });
});

describe("evidence", () => {
  it("fingerprints the record and detects any later edit", () => {
    const e = captureEvidence("listing", { id: "L1", title: "Acrne Skates", price: 20 }, [{ key: "lookalike", weight: 3, reason: "r" }], "2026-12-18T00:00:00.000Z");
    expect(e.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(verifyEvidence(e)).toBe(true);
    expect(verifyEvidence({ ...e, snapshot: { ...e.snapshot, price: 200 } })).toBe(false);
    expect(verifyEvidence({ ...e, capturedAt: "2026-12-19T00:00:00.000Z" })).toBe(false);
    expect(verifyEvidence({ ...e, signals: [] })).toBe(false);
  });
  it("is stable no matter the key order", () => {
    const a = captureEvidence("account", { id: "A", b: 1, a: 2 }, [], "t");
    const b = captureEvidence("account", { a: 2, id: "A", b: 1 }, [], "t");
    expect(a.sha256).toBe(b.sha256);
  });
  it("captures evidence only for flagged items", () => {
    expect(withEvidence("listing", scoreListing(listing(), brand)).evidence).toBeUndefined();
    expect(withEvidence("listing", scoreListing(listing({ price: 20 }), brand)).evidence?.itemId).toBe("x");
  });
});

describe("CSV", () => {
  it("handles quotes, commas, and line breaks", () => {
    const rows = parseCsv('title,price\n"Skates, ""fast"" ones",20\r\nPlain,5\n');
    expect(rows).toEqual([{ title: 'Skates, "fast" ones', price: "20" }, { title: "Plain", price: "5" }]);
  });
  it("round-trips listings and fills safe defaults", () => {
    const l = listing({ id: "L1", title: 'Acme "Pro", new', description: "a,b" });
    const back = listingsFromCsv(listingsToCsv([l]))[0];
    expect(back).toEqual({ ...l });
    const bare = listingsFromCsv('title,price,seller_age_days\nThing,"$1,200",')[0];
    expect(bare.price).toBe(1200);
    expect(bare.sellerAgeDays).toBe(9999);
    expect(bare.condition).toBe("new");
    expect(accountsFromCsv("handle,verified\n@x,yes")[0]).toMatchObject({ handle: "x", verified: true });
  });
});

describe("eval on held-out brands", () => {
  it("beats both baselines and keeps false alarms low", () => {
    const r = evaluate("test");
    expect(r.listings.ours.f1).toBeGreaterThan(r.listings.baseline.f1);
    expect(r.listings.ours.recall).toBeGreaterThanOrEqual(0.85);
    expect(r.listings.ours.fp).toBeLessThanOrEqual(1);
    expect(r.accounts.ours.f1).toBeGreaterThan(r.accounts.baseline.f1 + 0.25);
  });
  it("dev split stays clean", () => {
    const r = evaluate("dev");
    expect(r.listings.ours.f1).toBe(1);
    expect(r.accounts.ours.f1).toBe(1);
  });
  it("fixtures have both labels in every brand", () => {
    for (const b of brands) {
      expect(new Set(b.listings.map((l) => l.label)).size).toBe(2);
      expect(new Set(b.accounts.map((a) => a.label)).size).toBe(2);
    }
  });
});

describe("API", () => {
  const req = (body: unknown) => new Request("http://x/api/scan", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
  it("scores, sorts by risk, and attaches verifiable evidence", async () => {
    const res = await POST(req({ brand, listings: [listing({ id: "ok" }), listing({ id: "bad", title: "Acrne Rocket Skates", price: 20 })], accounts: [account({ handle: "acme_help" })] }));
    expect(res.status).toBe(200);
    const d = await res.json();
    expect(d.listings.map((r: any) => r.item.id)).toEqual(["bad", "ok"]);
    expect(verifyEvidence(d.listings[0].evidence)).toBe(true);
    expect(d.listings[1].evidence).toBeUndefined();
    expect(d.accounts[0].flagged).toBe(true);
  });
  it("rejects bad input", async () => {
    expect((await POST(req("nope"))).status).toBe(400);
    expect((await POST(req({ brand: { name: " " }, listings: [listing()] }))).status).toBe(400);
    expect((await POST(req({ brand, listings: [], accounts: [] }))).status).toBe(400);
  });
});
