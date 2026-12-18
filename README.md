# Counterfeit Listing Detector

A small Next.js app for brand protection. Give it a brand profile (products with list prices, official accounts, authorized sellers), paste marketplace listings and social accounts as CSV, and it returns a review queue, highest risk first.

- **Every flag explains itself** in plain English: "Title spells the brand as "Kestre1" instead of "Kestrel"", "Priced at 28% of the $160 list price, new", "Seller account is 8 days old with 2 ratings".
- **Evidence is captured at scan time.** Each flagged item gets a frozen copy of what was seen, why it was flagged, and when, fingerprinted with SHA-256. Changing any field afterward breaks the fingerprint (`verifyEvidence`).
- **A reviewer decides.** Each card has **Send to takedown** or **Dismiss** (with undo), and **Export evidence** downloads the queued records as JSON for a takedown request.
- Authorized sellers and official accounts are never flagged, and fan accounts that say they're unaffiliated are scored down.

![Review queue](docs/screenshot.png)

## What it checks

| Listings | Accounts |
|---|---|
| Look-alike brand spelling (`Aure1ia`, `Kestrall`) | Brand in the handle, but not an official account |
| Counterfeit wording (`replica`, `1:1`, `AAA`, `dupe`, `inspired`, `OEM`) | Character swaps that hide the brand (`v0ltix_deals`) |
| Price far below list for a *new* item (used items get a much lower bar) | Claims a brand role: official, support, giveaway, outlet |
| Brand-new seller with almost no ratings | Unverified, display name copies the brand |
| Bulk lots, ships from a factory, a new seller insisting it's "authentic" | Bio asks you to DM, log in, or click a link |

The weights are simple and visible in [`lib/detect.ts`](lib/detect.ts), so a reviewer can predict what will be flagged.

## Results

The eval uses 4 fictional brands I wrote (handbags, earbuds, sneakers, watches): 66 listings and 39 accounts, each hand-labeled. The rules were tuned on 2 dev brands (Aurelia, Voltix) only. The 2 test brands (Kestrel, Orrin) were scored once, after the rules were frozen.

| Held-out test brands | Precision | Recall | F1 |
|---|---|---|---|
| **Listings** (31), these rules | 92.3% | **85.7%** | **88.9%** |
| Listings, baseline: new item under 50% of list | 100% | 71.4% | 83.3% |
| **Accounts** (19), these rules | 100% | 100% | **100%** |
| Accounts, baseline: handle contains the brand | 60.0% | 75.0% | 66.7% |

Where it fails on the test brands:

- **Missed** "Kestrel Court Classic, PK quality". "PK" is counterfeit-seller slang that was not in the dev data, so the word list did not know it. "Homage" and "super clone" were not in the list either, but both of those listings were still caught on price.
- **Missed** a counterfeit priced near list ("Kestrel Ridge Trail size 10", $175 vs $185) from a 4-day-old seller shipping "from overseas factory". It scored 2.5, just under the bar of 3.
- **False alarm** on a real kids-size shoe resold by a new seller at 59% of the adult list price. The tool does not know about kids' sizes.

**Read these numbers with care.** I wrote the listings, accounts, and labels myself, and they are cleaner and smaller than a real marketplace. The dev/test split guards against tuning to the test set, not against my own bias. The listing win over the price baseline is real but modest; most of the gain is recall. The account result is perfect on 19 accounts, which is too few to promise anything. Photos are not checked at all.

Reproduce: `npm run eval` (add `-- -v` to print every miss).

## Tests

- **25 Vitest tests**: each listing and account rule, authorized and official skips, the threshold edge, used vs new pricing, fan disclaimers, evidence fingerprints (and that editing a snapshot, the time, or the reasons breaks them), CSV quoting and defaults, the API, and an eval gate on the test brands.
- A test caught a real bug while I was writing them: a blank `seller_age_days` cell was read as **0 days**, which would make every seller with missing data look brand new. Blank cells now mean "unknown".
- To check the tests, I planted 18 bugs one at a time. The first run caught 16. I added tests for the 2 it missed (the new-seller rule using "or" instead of "and", and the fan disclaimer having no effect), and now all 18 are caught.
- **11 browser checks** (`e2e/e2e.mjs`, Playwright with Chrome): empty input error, load and scan the example, flagged counts match the eval, reasons and fingerprints shown, queue a card, export the evidence file and check its hash, dismiss and undo, and the not-flagged list explains authorized sellers.

CI runs the type check, tests, eval, and build on every push.

## Run it

Requires Node.js 22.

```bash
npm install
npm run dev     # http://localhost:3000, click "Load example", then "Scan"
npm test        # 25 tests
npm run eval
npm run build && npm start   # then: node e2e/e2e.mjs http://localhost:3000
```

`POST /api/scan` takes `{ brand, listings, accounts }` and returns scored results with evidence for flagged items.

## What's next

- Score real listings (with permission), which will add slang like "PK" and "homage" and show the real false-alarm rate.
- Compare product photos (perceptual hashes) against the brand's official images.
- Let a model suggest new counterfeit wording from dismissed and approved cards, with a person approving each new word.
