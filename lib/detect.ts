// Rule-based scoring for brand abuse. Each rule that fires adds weight and a plain-English
// reason, so a reviewer can see exactly why something was flagged.
import type { Account, BrandProfile, Listing, Result, Signal } from "./types";
import { lookalikeOf, normalize, tokens } from "./text";

export const LISTING_THRESHOLD = 3;
export const ACCOUNT_THRESHOLD = 4;

// Seller wording that admits a listing is not the real product (taken from the dev listings).
const REPLICA = /\b(replica|replica-grade|1:1|aaa|mirror quality|dupe|inspired|original quality|factory direct|oem|copy)\b/i;
const BULK = /\b(wholesale|\d{2,}\s?(units|pieces|pcs))\b/i;
const OVERSEAS = /\b(overseas|from (the )?factory)\b/i;
const AUTH_CLAIM = /\b(authentic|genuine)\b/i;
const IMPERSONATION_WORDS = /(official|support|help|care|customer|giveaway|outlet|store|shop|deals?)/i;
const ASKS_FOR_ACTION = /\b(dm|login|log in|click|link|order number|refunds?|warranty claims?)\b/i;
const DISCLAIMER = /\b(not affiliated|unofficial|fan|fans|independent)\b/i;

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function scoreListing(l: Listing, brand: BrandProfile): Result<Listing> {
  const signals: Signal[] = [];
  const add = (key: string, weight: number, reason: string) => signals.push({ key, weight, reason });
  if (brand.authorizedSellers.some((s) => sameName(s, l.seller))) {
    return { item: l, score: 0, flagged: false, signals: [{ key: "authorized", weight: 0, reason: `${l.seller} is an authorized seller.` }] };
  }
  const text = `${l.title} ${l.description}`;
  const look = tokens(l.title).find((t) => lookalikeOf(t, brand.name));
  if (look) add("lookalike", 3, `Title spells the brand as "${look}" instead of "${brand.name}".`);
  const rep = text.match(REPLICA);
  if (rep) add("replica_terms", 3, `Listing uses counterfeit wording: "${rep[0]}".`);
  const msrp = l.product ? brand.products[l.product] : undefined;
  if (msrp) {
    const r = l.price / msrp;
    const pct = Math.round(r * 100);
    if (l.condition === "new") {
      if (r < 0.4) add("price", 3, `Priced at ${pct}% of the $${msrp} list price, new.`);
      else if (r < 0.6) add("price", 1.5, `Priced at ${pct}% of the $${msrp} list price, new.`);
    } else if (r < 0.2) add("price", 1.5, `Priced at ${pct}% of list even for a ${l.condition} item.`);
  }
  const newSeller = l.sellerAgeDays < 30 && l.sellerRatings < 10;
  if (newSeller) add("new_seller", 1.5, `Seller account is ${l.sellerAgeDays} day${l.sellerAgeDays === 1 ? "" : "s"} old with ${l.sellerRatings} rating${l.sellerRatings === 1 ? "" : "s"}.`);
  const bulk = text.match(BULK);
  if (bulk) add("bulk", 1.5, `Selling in bulk: "${bulk[0]}".`);
  const overseas = text.match(OVERSEAS);
  if (overseas) add("ships_from_factory", 1, `Ships "${overseas[0]}".`);
  if (newSeller && AUTH_CLAIM.test(text)) add("auth_claim", 1, "A brand-new seller insists the item is authentic.");
  const score = signals.reduce((n, s) => n + s.weight, 0);
  return { item: l, score, flagged: score >= LISTING_THRESHOLD, signals };
}

export function scoreAccount(a: Account, brand: BrandProfile): Result<Account> {
  const signals: Signal[] = [];
  const add = (key: string, weight: number, reason: string) => signals.push({ key, weight, reason });
  const handle = a.handle.replace(/^@/, "");
  if (brand.officialHandles.some((h) => sameName(h, handle))) return { item: a, score: 0, flagged: false, signals: [{ key: "official", weight: 0, reason: "This is one of the brand's own accounts." }] };
  if (brand.authorizedSellers.some((h) => sameName(h, handle))) return { item: a, score: 0, flagged: false, signals: [{ key: "authorized", weight: 0, reason: "This is an authorized seller." }] };
  const b = brand.name.toLowerCase();
  const raw = handle.toLowerCase().replace(/[._-]/g, "");
  const norm = normalize(handle).replace(/[._-]/g, "");
  // Only exact or character-swapped uses count for handles: real words one letter away
  // from a brand ("aurelio", "voltx") are too common to treat as impersonation.
  const usesBrand = raw.includes(b) || norm.includes(b);
  if (!usesBrand) return { item: a, score: 0, flagged: false, signals: [] };
  add("brand_in_handle", 2, `Handle "@${handle}" uses the brand name but is not an official account.`);
  if (!raw.includes(b)) add("lookalike", 2, `Handle disguises the brand with look-alike characters.`);
  const words = `${handle} ${a.displayName}`.match(IMPERSONATION_WORDS);
  if (words) add("impersonation_words", 2, `Claims a brand role: "${words[0]}".`);
  if (!a.verified) add("unverified", 1, "Account is not verified.");
  if (sameName(a.displayName, brand.name)) add("same_display_name", 1, `Display name is exactly "${brand.name}".`);
  if (ASKS_FOR_ACTION.test(a.bio)) add("asks_for_action", 1, `Bio asks people to act: "${a.bio}".`);
  if (DISCLAIMER.test(`${a.displayName} ${a.bio} ${handle}`)) add("disclaimer", -3, "Says it is a fan or unaffiliated account.");
  const score = signals.reduce((n, s) => n + s.weight, 0);
  return { item: a, score, flagged: score >= ACCOUNT_THRESHOLD, signals };
}
