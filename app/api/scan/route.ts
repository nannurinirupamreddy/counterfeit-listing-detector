import { scoreAccount, scoreListing } from "../../../lib/detect";
import { withEvidence } from "../../../lib/evidence";
import type { Account, BrandProfile, Listing } from "../../../lib/types";

export const MAX_ITEMS = 500;

export async function POST(req: Request): Promise<Response> {
  let body: any;
  try { body = await req.json(); } catch { return Response.json({ error: "Body must be JSON." }, { status: 400 }); }
  const b = body?.brand;
  if (!b || typeof b.name !== "string" || !b.name.trim()) return Response.json({ error: "Add the brand name." }, { status: 400 });
  const brand: BrandProfile = {
    name: b.name.trim(),
    products: Object.fromEntries(Object.entries(b.products ?? {}).filter(([, v]) => typeof v === "number" && v > 0)) as Record<string, number>,
    officialHandles: (b.officialHandles ?? []).map((h: string) => String(h).replace(/^@/, "").toLowerCase()),
    authorizedSellers: (b.authorizedSellers ?? []).map(String),
  };
  const listings: Listing[] = Array.isArray(body.listings) ? body.listings.slice(0, MAX_ITEMS) : [];
  const accounts: Account[] = Array.isArray(body.accounts) ? body.accounts.slice(0, MAX_ITEMS) : [];
  if (!listings.length && !accounts.length) return Response.json({ error: "Paste at least one listing or account." }, { status: 400 });
  const capturedAt = new Date().toISOString();
  const byScore = (x: { score: number }, y: { score: number }) => y.score - x.score;
  return Response.json({
    capturedAt,
    listings: listings.map((l) => withEvidence("listing", scoreListing(l, brand), capturedAt)).sort(byScore),
    accounts: accounts.map((a) => withEvidence("account", scoreAccount(a, brand), capturedAt)).sort(byScore),
  });
}
