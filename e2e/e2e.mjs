// Browser check against a running server: node e2e/e2e.mjs http://localhost:3200
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const base = process.argv[2] || "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1300, height: 1000 }, acceptDownloads: true });
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; console.log("ok -", m); };

await page.goto(base);
await page.getByRole("button", { name: "Scan" }).click();
ok((await page.locator("p[role=alert]").innerText()).includes("Add the brand name"), "scanning with no brand shows a clear error");

await page.getByRole("button", { name: "Load example" }).click();
await page.getByRole("button", { name: "Scan" }).click();
await page.getByTestId("counts").waitFor();
const listingsHeading = await page.getByRole("heading", { name: /^Listings:/ }).innerText();
const accountsHeading = await page.getByRole("heading", { name: /^Accounts:/ }).innerText();
ok(/Listings: 7 flagged of 17/.test(listingsHeading), `listings heading reads "${listingsHeading}"`);
ok(/Accounts: 4 flagged of 10/.test(accountsHeading), `accounts heading reads "${accountsHeading}"`);
const first = page.getByTestId("flagged").first();
ok((await first.locator("li").count()) >= 2, "top card lists its reasons");
ok(/SHA-256 [0-9a-f]{16}/.test(await first.locator(".hash").innerText()), "top card shows its evidence fingerprint");
await page.screenshot({ path: "docs/screenshot.png", fullPage: true });

const exportBtn = page.getByRole("button", { name: "Export evidence (JSON)" });
ok(await exportBtn.isDisabled(), "export is off until something is queued");
await first.getByRole("button", { name: "Send to takedown" }).click();
ok((await page.getByTestId("counts").innerText()).startsWith("1 queued"), "queuing a card updates the count");
const [download] = await Promise.all([page.waitForEvent("download"), exportBtn.click()]);
const evidence = JSON.parse(await readFile(await download.path(), "utf8"));
ok(evidence.length === 1 && /^[0-9a-f]{64}$/.test(evidence[0].sha256) && evidence[0].signals.length > 0, "export downloads the queued evidence with its hash");

const second = page.getByTestId("flagged").nth(1);
await second.getByRole("button", { name: "Dismiss" }).click();
ok(await second.getByText("Dismissed").isVisible(), "dismissing marks the card");
await second.getByRole("button", { name: "Undo" }).click();
ok(await second.getByRole("button", { name: "Send to takedown" }).isVisible(), "undo puts the card back in the queue");
await page.getByText(/Not flagged \(/).first().click();
ok(await page.getByText("StrideHouse is an authorized seller.").first().isVisible(), "not-flagged list explains why authorized sellers were skipped");

await browser.close();
console.log(`${n} browser checks passed`);
