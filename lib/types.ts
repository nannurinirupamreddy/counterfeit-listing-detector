export interface BrandProfile {
  name: string;
  products: Record<string, number>; // product name -> list price (MSRP)
  officialHandles: string[];
  authorizedSellers: string[];
}
export interface Listing {
  id: string; url: string; title: string; price: number; product: string | null;
  seller: string; sellerAgeDays: number; sellerRatings: number;
  condition: "new" | "used" | "refurbished"; description: string;
}
export interface Account { id: string; handle: string; displayName: string; verified: boolean; followers: number; bio: string }
export interface Signal { key: string; weight: number; reason: string }
export interface Evidence { itemId: string; kind: "listing" | "account"; capturedAt: string; snapshot: Record<string, unknown>; signals: Signal[]; sha256: string }
export interface Result<T> { item: T; score: number; flagged: boolean; signals: Signal[]; evidence?: Evidence }
