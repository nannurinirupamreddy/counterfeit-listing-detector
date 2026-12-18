import type { Account, Listing } from "./types";

/** Minimal CSV parser: commas, double-quoted fields, "" for a literal quote. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x.trim())) rows.push(row);
  if (rows.length < 2) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}

// A blank cell means "unknown", so it gets the default, not 0 (0 days would look like a brand-new seller).
const num = (v: string | undefined, d = 0) => {
  const t = String(v ?? "").replace(/[$,]/g, "").trim();
  if (!t) return d;
  const n = Number(t);
  return Number.isFinite(n) ? n : d;
};

export function listingsFromCsv(text: string): Listing[] {
  return parseCsv(text).filter((r) => r.title).map((r, i) => ({
    id: r.id || `L${i + 1}`, url: r.url || "", title: r.title, price: num(r.price), product: r.product || null,
    seller: r.seller || "", sellerAgeDays: num(r.seller_age_days, 9999), sellerRatings: num(r.seller_ratings, 9999),
    condition: (["used", "refurbished"].includes((r.condition || "").toLowerCase()) ? r.condition.toLowerCase() : "new") as Listing["condition"],
    description: r.description || "",
  }));
}

export function accountsFromCsv(text: string): Account[] {
  return parseCsv(text).filter((r) => r.handle).map((r, i) => ({
    id: r.id || `A${i + 1}`, handle: r.handle.replace(/^@/, ""), displayName: r.display_name || "",
    verified: /^(true|yes|1)$/i.test(r.verified || ""), followers: num(r.followers), bio: r.bio || "",
  }));
}

const q = (v: unknown) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function listingsToCsv(ls: Listing[]): string {
  const h = ["title", "price", "product", "seller", "seller_age_days", "seller_ratings", "condition", "url", "description"];
  return [h.join(","), ...ls.map((l) => [l.title, l.price, l.product ?? "", l.seller, l.sellerAgeDays, l.sellerRatings, l.condition, l.url, l.description].map(q).join(","))].join("\n");
}
export function accountsToCsv(as: Account[]): string {
  const h = ["handle", "display_name", "verified", "followers", "bio"];
  return [h.join(","), ...as.map((a) => [a.handle, a.displayName, a.verified, a.followers, a.bio].map(q).join(","))].join("\n");
}
