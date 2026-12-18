import { evaluate } from "./metrics";
const pct = (x: number) => (100 * x).toFixed(1) + "%";
const show = (name: string, r: any) => console.log(`${name.padEnd(9)} ours P ${pct(r.ours.precision)} R ${pct(r.ours.recall)} F1 ${pct(r.ours.f1)} (tp ${r.ours.tp} fp ${r.ours.fp} fn ${r.ours.fn})   baseline P ${pct(r.baseline.precision)} R ${pct(r.baseline.recall)} F1 ${pct(r.baseline.f1)}`);
for (const split of ["dev", "test"] as const) {
  if (split === "test" && process.argv.includes("--dev-only")) continue;
  const r = evaluate(split);
  console.log(`\n== ${split}: ${r.listings.n} listings, ${r.accounts.n} accounts ==`);
  show("listings", r.listings); show("accounts", r.accounts);
  if (process.argv.includes("-v")) r.misses.forEach((m) => console.log("  " + m));
}
