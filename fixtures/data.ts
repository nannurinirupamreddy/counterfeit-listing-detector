// Fictional brands, listings and social accounts written for this project, each
// hand-labeled. Dev brands (Aurelia, Voltix) are used to tune the rules. Test brands
// (Kestrel, Orrin) are scored once, after the rules are frozen.
import type { BrandProfile, Listing, Account } from "../lib/types";

export type ListingLabel = "counterfeit" | "legit";
export type AccountLabel = "impersonator" | "legit";
export interface LabeledListing extends Listing { label: ListingLabel }
export interface LabeledAccount extends Account { label: AccountLabel }
export interface FixtureBrand { profile: BrandProfile; split: "dev" | "test"; listings: LabeledListing[]; accounts: LabeledAccount[] }

type L = [ListingLabel, string, number, string | null, string, number, number, Listing["condition"], string?];
type A = [AccountLabel, string, string, boolean, number, string?];

function build(brand: string, rows: L[], accts: A[]) {
  const listings: LabeledListing[] = rows.map(([label, title, price, product, seller, sellerAgeDays, sellerRatings, condition, description], i) => ({
    id: `${brand.toLowerCase()}-L${i + 1}`, url: `https://market.example/${brand.toLowerCase()}/${i + 1}`,
    label, title, price, product, seller, sellerAgeDays, sellerRatings, condition, description: description ?? "",
  }));
  const accounts: LabeledAccount[] = accts.map(([label, handle, displayName, verified, followers, bio], i) => ({
    id: `${brand.toLowerCase()}-A${i + 1}`, label, handle, displayName, verified, followers, bio: bio ?? "",
  }));
  return { listings, accounts };
}

const aurelia = build("Aurelia", [
  ["counterfeit", "Aure1ia Luna Tote Black Leather", 89, "Luna Tote", "luxbags_outlet88", 12, 3, "new", "Top quality, fast shipping."],
  ["counterfeit", "AAA Replica Aurelia Sol Crossbody 1:1 mirror quality", 65, "Sol Crossbody", "mirrorbags", 40, 210, "new"],
  ["counterfeit", "Aurelia Luna Tote NEW with tags", 119, "Luna Tote", "deals4you_2024", 6, 0, "new", "Brand new authentic. Limited stock."],
  ["counterfeit", "Aurelia inspired Luna-style tote dupe", 39, "Luna Tote", "dupehaus", 300, 1500, "new", "Looks just like the real thing for a fraction of the price."],
  ["counterfeit", "AURELlA Mira Wallet Gift Box", 35, "Mira Wallet", "giftzone_store", 20, 8, "new"],
  ["counterfeit", "Aurelia Sol Crossbody - original quality, factory direct", 95, "Sol Crossbody", "factorybagsco", 90, 45, "new"],
  ["counterfeit", "Aurelia Luna Tote Black", 395, "Luna Tote", "newbag_seller", 3, 0, "new", "Same as store. Replica-grade leather, ships from overseas warehouse."],
  ["counterfeit", "Aurelia Mira Wallet", 140, "Mira Wallet", "wallets_wholesale", 15, 2, "new", "Wholesale lot available, 50 pieces."],
  ["legit", "Aurelia Luna Tote Black", 420, "Luna Tote", "Aurelia Official Store", 2000, 9000, "new"],
  ["legit", "Aurelia Sol Crossbody, gently used, receipt included", 160, "Sol Crossbody", "closet_cleanout_jen", 900, 64, "used"],
  ["legit", "Aurelia Mira Wallet - 30% off holiday sale", 105, "Mira Wallet", "Bergdorf Lane", 3000, 12000, "new"],
  ["legit", "Pre-owned Aurelia Luna Tote, some wear", 150, "Luna Tote", "vintage_finds_ny", 1500, 300, "used"],
  ["legit", "Dust bag compatible with Aurelia Luna Tote", 18, null, "bagcare_co", 700, 800, "new"],
  ["legit", "Aurelia Sol Crossbody", 280, "Sol Crossbody", "Bergdorf Lane", 3000, 12000, "new"],
  ["legit", "Leather tote bag, Luna style, no brand", 55, null, "maker_studio", 500, 220, "new", "Handmade unbranded tote."],
  ["legit", "Aurelia Mira Wallet, new in box", 150, "Mira Wallet", "anna_resells", 400, 37, "new"],
  ["legit", "Aurelia Luna Tote, authentic with store receipt", 360, "Luna Tote", "secondlife_luxe", 1200, 850, "used"],
  ["legit", "Aurelia gift card $100", 100, null, "Aurelia Official Store", 2000, 9000, "new"],
], [
  ["impersonator", "aurelia_official_shop", "Aurelia Official", false, 1200, "Official outlet! DM for 70% off"],
  ["impersonator", "aure1ia", "Aurelia", false, 300, "Shop new bags"],
  ["impersonator", "aurelia.support.help", "Aurelia Support", false, 90, "Customer care. DM your order number"],
  ["impersonator", "aureliagiveaway", "Aurelia Giveaway", false, 5000, "Win a Luna Tote! Click the link"],
  ["impersonator", "aurelia_outlet_store", "Aurelia Outlet", false, 2200],
  ["legit", "aurelia", "Aurelia", true, 1200000],
  ["legit", "aureliasupport", "Aurelia Support", true, 40000],
  ["legit", "aurelia_fan_page", "Aurelia Fans", false, 800, "Unofficial fan account"],
  ["legit", "bergdorflane", "Bergdorf Lane", true, 30000],
  ["legit", "aurelio_pizza", "Aurelio's Pizza", false, 2000, "Best slice in town"],
]);

const voltix = build("Voltix", [
  ["counterfeit", "Voltlx Pulse Buds Pro Wireless", 29, "Pulse Buds Pro", "audio_hot_deals", 9, 1, "new"],
  ["counterfeit", "Pulse Buds Pro 1:1 copy, works with iPhone", 35, "Pulse Buds Pro", "ebuds_factory", 60, 400, "new", "Same chip as original Voltix."],
  ["counterfeit", "Voltix Pulse Buds - Wholesale 100 units", 45, "Pulse Buds", "shenbuds_trade", 25, 5, "new"],
  ["counterfeit", "VOLTIX Arc Headphones Noise Cancelling", 79, "Arc Headphones", "techdeals_now1", 2, 0, "new"],
  ["counterfeit", "Voltix Pulse Buds Pro OEM version", 99, "Pulse Buds Pro", "oem_audio_parts", 150, 60, "new", "OEM unbranded box, same factory."],
  ["counterfeit", "Volt1x Arc Headphones", 299, "Arc Headphones", "arc_headphone_store", 10, 0, "new"],
  ["counterfeit", "Voltix Pulse Buds genuine new sealed", 59, "Pulse Buds", "bestprice_electro", 14, 3, "new"],
  ["legit", "Voltix Pulse Buds Pro", 249, "Pulse Buds Pro", "Voltix Store", 2500, 40000, "new"],
  ["legit", "Voltix Pulse Buds, refurbished by Voltix", 119, "Pulse Buds", "TechMart", 4000, 90000, "refurbished"],
  ["legit", "Voltix Arc Headphones Black Friday deal", 229, "Arc Headphones", "TechMart", 4000, 90000, "new"],
  ["legit", "Used Voltix Pulse Buds, left bud scratched", 60, "Pulse Buds", "college_sale_mike", 400, 12, "used"],
  ["legit", "Silicone ear tips for Voltix Pulse Buds (3 pairs)", 9, null, "fitparts", 800, 2000, "new"],
  ["legit", "Charging case replacement compatible with Voltix Pulse Buds", 25, null, "repairhub", 600, 450, "new"],
  ["legit", "Voltix Arc Headphones open box", 280, "Arc Headphones", "gadget_returns", 1100, 3000, "used"],
  ["legit", "Voltix Pulse Buds Pro, new sealed", 230, "Pulse Buds Pro", "maria_sells", 250, 18, "new"],
  ["legit", "Wireless earbuds, Bluetooth 5.3", 22, null, "budget_audio", 400, 900, "new"],
  ["legit", "Voltix Pulse Buds", 199, "Pulse Buds", "Voltix Store", 2500, 40000, "new"],
], [
  ["impersonator", "voltix_official", "Voltix", false, 400],
  ["impersonator", "voltixhelpdesk", "Voltix Help", false, 150, "DM us your login to fix your account"],
  ["impersonator", "v0ltix_deals", "Voltix Deals", false, 900],
  ["impersonator", "voltix.giveaways", "Voltix Giveaways", false, 7000],
  ["legit", "voltix", "Voltix", true, 800000],
  ["legit", "voltixhelp", "Voltix Help", true, 20000],
  ["legit", "voltaire_quotes", "Voltaire Quotes", false, 15000],
  ["legit", "techmart", "TechMart", true, 250000],
  ["legit", "voltix_reviews_by_sam", "Sam reviews Voltix gear", false, 3000, "Independent reviews. Not affiliated."],
  ["legit", "volt_x_fitness", "Volt X Fitness", false, 1200, "Gym in Austin"],
]);

const kestrel = build("Kestrel", [
  ["counterfeit", "Kestre1 Glide Runner Mens Running Shoes", 45, "Glide Runner", "sneakerzone_77", 8, 2, "new"],
  ["counterfeit", "Kestrel Ridge Trail UA top quality replica", 60, "Ridge Trail", "repsneaks", 120, 300, "new"],
  ["counterfeit", "Kestrel Glide Runner 1:1 batch", 70, "Glide Runner", "topbatch_kicks", 45, 80, "new"],
  ["counterfeit", "KESTREL Court Classic White - 80% OFF clearance", 24, "Court Classic", "clearance_kicks_shop", 5, 0, "new"],
  ["counterfeit", "Kestrel Court Classic, PK quality", 110, "Court Classic", "pk_god_store", 200, 150, "new"],
  ["counterfeit", "Kestrel Ridge Trail size 10", 175, "Ridge Trail", "kicks_fast", 4, 0, "new", "Ships in 2-3 weeks from overseas factory."],
  ["counterfeit", "Kestrall Glide Runner", 85, "Glide Runner", "runfast_store", 30, 6, "new"],
  ["counterfeit", "Kestrel-inspired Glide runners, dupe", 39, "Glide Runner", "dupekicks", 500, 2000, "new"],
  ["legit", "Kestrel Glide Runner", 160, "Glide Runner", "StrideHouse", 3000, 25000, "new"],
  ["legit", "Kestrel Ridge Trail end of season sale", 129, "Ridge Trail", "Kestrel", 4000, 60000, "new"],
  ["legit", "Used Kestrel Glide Runner size 9, 100 miles", 40, "Glide Runner", "trailrunner_sam", 1300, 40, "used"],
  ["legit", "Kestrel Court Classic", 120, "Court Classic", "StrideHouse", 3000, 25000, "new"],
  ["legit", "Shoe laces for Kestrel Glide Runner", 8, null, "laceworks", 900, 1500, "new"],
  ["legit", "Kestrel Court Classic, worn twice", 70, "Court Classic", "closet_swap_li", 600, 22, "used"],
  ["legit", "Running shoes, mesh, unbranded", 30, null, "shoe_basics", 700, 500, "new"],
  ["legit", "Kestrel Glide Runner kids size, new in box", 95, "Glide Runner", "tom_resale", 15, 1, "new"],
  ["legit", "Kestrel Ridge Trail new in box", 150, "Ridge Trail", "dan_resells", 700, 54, "new"],
], [
  ["impersonator", "kestrel_official_store", "Kestrel", false, 800, "Official store, 80% off"],
  ["impersonator", "kestre1run", "Kestrel Run", false, 200],
  ["impersonator", "kestrelsupport", "Kestrel Support", false, 60, "Refunds via DM"],
  ["impersonator", "kestrel_giveaway2026", "Kestrel Giveaway", false, 4000],
  ["legit", "kestrelrun", "Kestrel Running", true, 600000],
  ["legit", "kestrel", "Kestrel", true, 900000],
  ["legit", "kestrel_birdwatch", "Kestrel Birdwatching", false, 900, "Photos of falcons"],
  ["legit", "stridehouse", "StrideHouse", true, 45000],
  ["legit", "kestrel_runners_club_nyc", "NYC runners in Kestrels", false, 1500, "Fan club. Not affiliated."],
  ["legit", "kess_trellis", "Kess Trellis", false, 50],
]);

const orrin = build("Orrin", [
  ["counterfeit", "0rrin Meridian Automatic Watch", 79, "Meridian Automatic", "luxtime_deals", 11, 1, "new"],
  ["counterfeit", "Orrin Tide Diver AAA swiss movement", 120, "Tide Diver", "aaa_watches_hk", 300, 500, "new"],
  ["counterfeit", "Orrin Meridian Automatic super clone", 190, "Meridian Automatic", "clonetime", 80, 90, "new"],
  ["counterfeit", "Orrin Field Quartz brand new, cheap!", 35, "Field Quartz", "watchstore_2025", 3, 0, "new"],
  ["counterfeit", "Orrin Tide Diver (homage)", 60, "Tide Diver", "homage_watchworks", 1000, 3000, "new"],
  ["counterfeit", "Orrln Field Quartz", 150, "Field Quartz", "timeshop_eu", 18, 4, "new"],
  ["legit", "Orrin Meridian Automatic", 650, "Meridian Automatic", "Orrin Watches", 3000, 20000, "new"],
  ["legit", "Orrin Tide Diver, pre-owned with papers", 300, "Tide Diver", "watch_collector_ray", 2000, 210, "used"],
  ["legit", "Orrin Field Quartz 25% off", 165, "Field Quartz", "Hour & Co", 2500, 8000, "new"],
  ["legit", "Replacement strap for Orrin Tide Diver", 25, null, "strapcraft", 900, 700, "new"],
  ["legit", "Orrin Meridian Automatic, used, needs service", 240, "Meridian Automatic", "estate_sales_ny", 1600, 400, "used"],
  ["legit", "Watch winder fits Orrin Meridian", 45, null, "winderpro", 1100, 900, "new"],
  ["legit", "Orrin Field Quartz, gift, never worn", 180, "Field Quartz", "lisa_m", 90, 3, "new"],
  ["legit", "Orrin Tide Diver", 480, "Tide Diver", "Hour & Co", 2500, 8000, "new"],
], [
  ["impersonator", "orrin_watches_official", "Orrin Watches", false, 600],
  ["impersonator", "0rrinwatches", "Orrin Watches", false, 300],
  ["impersonator", "orrin.care", "Orrin Customer Care", false, 40, "Warranty claims via DM"],
  ["impersonator", "orrinwatch_deals", "Orrin Deals", false, 1100],
  ["legit", "orrinwatches", "Orrin Watches", true, 300000],
  ["legit", "orrin", "Orrin", true, 150000],
  ["legit", "hourandco", "Hour & Co", true, 60000],
  ["legit", "orrin_hatch_fans", "Orrin Hatch archive", false, 300],
  ["legit", "orrin_collectors", "Orrin Collectors Forum", false, 2500, "Independent collectors. Not affiliated."],
]);

export const brands: FixtureBrand[] = [
  { split: "dev", profile: { name: "Aurelia", products: { "Luna Tote": 420, "Sol Crossbody": 280, "Mira Wallet": 150 }, officialHandles: ["aurelia", "aureliasupport"], authorizedSellers: ["Aurelia Official Store", "Bergdorf Lane", "bergdorflane"] }, ...aurelia },
  { split: "dev", profile: { name: "Voltix", products: { "Pulse Buds": 199, "Pulse Buds Pro": 249, "Arc Headphones": 349 }, officialHandles: ["voltix", "voltixhelp"], authorizedSellers: ["Voltix Store", "TechMart", "techmart"] }, ...voltix },
  { split: "test", profile: { name: "Kestrel", products: { "Glide Runner": 160, "Ridge Trail": 185, "Court Classic": 120 }, officialHandles: ["kestrelrun", "kestrel"], authorizedSellers: ["Kestrel", "StrideHouse", "stridehouse"] }, ...kestrel },
  { split: "test", profile: { name: "Orrin", products: { "Meridian Automatic": 650, "Tide Diver": 480, "Field Quartz": 220 }, officialHandles: ["orrinwatches", "orrin"], authorizedSellers: ["Orrin Watches", "Hour & Co", "hourandco"] }, ...orrin },
];
