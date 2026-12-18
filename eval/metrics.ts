import { brands } from "../fixtures/data";
import { scoreAccount, scoreListing } from "../lib/detect";

/** Baselines: what a quick manual rule would do. */
export const priceOnly = (price: number, msrp: number | undefined, condition: string) => !!msrp && condition === "new" && price / msrp < 0.5;
export const handleContainsBrand = (handle: string, brand: string, official: string[]) =>
  handle.toLowerCase().includes(brand.toLowerCase()) && !official.includes(handle.toLowerCase());

export interface PRF { tp: number; fp: number; fn: number; tn: number; precision: number; recall: number; f1: number }
function prf(pairs: [boolean, boolean][]): PRF {
  const tp = pairs.filter(([g, p]) => g && p).length, fp = pairs.filter(([g, p]) => !g && p).length;
  const fn = pairs.filter(([g, p]) => g && !p).length, tn = pairs.filter(([g, p]) => !g && !p).length;
  const precision = tp + fp ? tp / (tp + fp) : 0, recall = tp + fn ? tp / (tp + fn) : 0;
  return { tp, fp, fn, tn, precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0 };
}

export function evaluate(split: "dev" | "test") {
  const lOurs: [boolean, boolean][] = [], lBase: [boolean, boolean][] = [], aOurs: [boolean, boolean][] = [], aBase: [boolean, boolean][] = [];
  const misses: string[] = [];
  for (const b of brands.filter((x) => x.split === split)) {
    for (const l of b.listings) {
      const gold = l.label === "counterfeit";
      const r = scoreListing(l, b.profile);
      lOurs.push([gold, r.flagged]);
      lBase.push([gold, priceOnly(l.price, l.product ? b.profile.products[l.product] : undefined, l.condition)]);
      if (gold !== r.flagged) misses.push(`listing ${gold ? "MISSED" : "FALSE ALARM"} (${r.score}): ${l.title}`);
    }
    for (const a of b.accounts) {
      const gold = a.label === "impersonator";
      const r = scoreAccount(a, b.profile);
      aOurs.push([gold, r.flagged]);
      aBase.push([gold, handleContainsBrand(a.handle, b.profile.name, b.profile.officialHandles)]);
      if (gold !== r.flagged) misses.push(`account ${gold ? "MISSED" : "FALSE ALARM"} (${r.score}): @${a.handle}`);
    }
  }
  return { listings: { ours: prf(lOurs), baseline: prf(lBase), n: lOurs.length }, accounts: { ours: prf(aOurs), baseline: prf(aBase), n: aOurs.length }, misses };
}
