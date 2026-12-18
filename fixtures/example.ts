// The "Load example" button uses the fictional Kestrel brand from the test set.
import { brands } from "./data";
import { accountsToCsv, listingsToCsv } from "../lib/csv";
const k = brands.find((b) => b.profile.name === "Kestrel")!;
const strip = <T extends { label: string }>(x: T) => { const { label, ...rest } = x; return rest; };
export const example = {
  name: k.profile.name,
  products: Object.entries(k.profile.products).map(([p, v]) => `${p}: ${v}`).join("\n"),
  officialHandles: k.profile.officialHandles.join(", "),
  authorizedSellers: k.profile.authorizedSellers.filter((s) => s !== s.toLowerCase()).join(", "),
  listingsCsv: listingsToCsv(k.listings.map(strip) as any),
  accountsCsv: accountsToCsv(k.accounts.map(strip) as any),
};
