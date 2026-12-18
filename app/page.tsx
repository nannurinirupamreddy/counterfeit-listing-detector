"use client";
import { useMemo, useState } from "react";
import type { Account, Listing, Result } from "../lib/types";
import { accountsFromCsv, listingsFromCsv } from "../lib/csv";
import { example } from "../fixtures/example";

type Status = "open" | "approved" | "dismissed";
type ScanResponse = { capturedAt: string; listings: Result<Listing>[]; accounts: Result<Account>[] };

const parseProducts = (t: string) => Object.fromEntries(t.split("\n").map((l) => l.split(":")).filter((p) => p.length === 2 && Number(p[1]) > 0).map(([k, v]) => [k.trim(), Number(v)]));
const list = (t: string) => t.split(",").map((x) => x.trim()).filter(Boolean);

export default function Page() {
  const [name, setName] = useState(""); const [products, setProducts] = useState("");
  const [official, setOfficial] = useState(""); const [authorized, setAuthorized] = useState("");
  const [listingsCsv, setListingsCsv] = useState(""); const [accountsCsv, setAccountsCsv] = useState("");
  const [data, setData] = useState<ScanResponse | null>(null); const [error, setError] = useState("");
  const [status, setStatus] = useState<Record<string, Status>>({}); const [busy, setBusy] = useState(false);

  async function scan() {
    setBusy(true); setError(""); setStatus({});
    try {
      const res = await fetch("/api/scan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        brand: { name, products: parseProducts(products), officialHandles: list(official), authorizedSellers: list(authorized) },
        listings: listingsFromCsv(listingsCsv), accounts: accountsFromCsv(accountsCsv) }) });
      const json = await res.json();
      if (!res.ok) { setError(json.error || "Scan failed."); setData(null); } else setData(json);
    } catch { setError("Could not reach the server."); }
    setBusy(false);
  }

  const approved = useMemo(() => !data ? [] : [...data.listings, ...data.accounts].filter((r) => r.evidence && status[r.item.id] === "approved").map((r) => r.evidence!), [data, status]);
  function exportEvidence() {
    const blob = new Blob([JSON.stringify(approved, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${name || "brand"}-takedown-evidence.json`; a.click();
  }

  const Card = ({ r, title, sub }: { r: Result<any>; title: string; sub: string }) => {
    const s = status[r.item.id] ?? "open";
    return (
      <div className={`card ${s}`} data-testid="flagged">
        <div className="top"><strong>{title}</strong><span className="score">risk {r.score}</span></div>
        <div className="meta">{sub}</div>
        <ul>{r.signals.map((g, i) => <li key={i}>{g.reason}</li>)}</ul>
        {r.evidence && <div className="hash">Evidence captured {new Date(r.evidence.capturedAt).toLocaleString()} · SHA-256 {r.evidence.sha256.slice(0, 16)}…</div>}
        <div className="row">
          {s === "open" ? (<>
            <button className="takedown" onClick={() => setStatus({ ...status, [r.item.id]: "approved" })}>Send to takedown</button>
            <button className="dismiss" onClick={() => setStatus({ ...status, [r.item.id]: "dismissed" })}>Dismiss</button>
          </>) : (<><span className={`status ${s}`}>{s === "approved" ? "Queued for takedown" : "Dismissed"}</span>
            <button onClick={() => setStatus({ ...status, [r.item.id]: "open" })}>Undo</button></>)}
        </div>
      </div>
    );
  };

  const section = (label: string, rows: Result<any>[], title: (r: Result<any>) => string, sub: (r: Result<any>) => string) => {
    const flagged = rows.filter((r) => r.flagged), clear = rows.filter((r) => !r.flagged);
    return (<>
      <h2>{label}: {flagged.length} flagged of {rows.length}</h2>
      {flagged.length === 0 && <p className="meta">Nothing flagged.</p>}
      {flagged.map((r) => <Card key={r.item.id} r={r} title={title(r)} sub={sub(r)} />)}
      {clear.length > 0 && <details><summary>Not flagged ({clear.length})</summary><ul>{clear.map((r) => <li key={r.item.id}>{title(r)}{r.signals[0] ? <span className="meta"> · {r.signals[0].reason}</span> : null}</li>)}</ul></details>}
    </>);
  };

  return (
    <main>
      <section>
        <h1>Counterfeit Listing Detector</h1>
        <p className="sub">Score marketplace listings and social accounts for brand abuse. Every flag shows its reasons and saves a fingerprinted copy of the evidence.</p>
        <label htmlFor="name">Brand name</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Kestrel" />
        <label htmlFor="products">Products and list prices (one per line, "Name: price")</label>
        <textarea id="products" value={products} onChange={(e) => setProducts(e.target.value)} placeholder="Glide Runner: 160" />
        <label htmlFor="official">Official account handles (comma-separated)</label>
        <input id="official" value={official} onChange={(e) => setOfficial(e.target.value)} />
        <label htmlFor="authorized">Authorized sellers (comma-separated)</label>
        <input id="authorized" value={authorized} onChange={(e) => setAuthorized(e.target.value)} />
        <label htmlFor="listings">Listings CSV (title, price, product, seller, seller_age_days, seller_ratings, condition, url, description)</label>
        <textarea id="listings" value={listingsCsv} onChange={(e) => setListingsCsv(e.target.value)} />
        <label htmlFor="accounts">Accounts CSV (handle, display_name, verified, followers, bio)</label>
        <textarea id="accounts" value={accountsCsv} onChange={(e) => setAccountsCsv(e.target.value)} />
        <div className="row">
          <button onClick={() => { setName(example.name); setProducts(example.products); setOfficial(example.officialHandles); setAuthorized(example.authorizedSellers); setListingsCsv(example.listingsCsv); setAccountsCsv(example.accountsCsv); }}>Load example</button>
          <button className="primary" onClick={scan} disabled={busy}>{busy ? "Scanning..." : "Scan"}</button>
        </div>
        {error && <p className="err" role="alert">{error}</p>}
      </section>
      <section>
        {!data ? <p className="meta">Results appear here, highest risk first.</p> : (<>
          <div className="counts" data-testid="counts">{approved.length} queued for takedown
            <button style={{ marginLeft: 10 }} disabled={!approved.length} onClick={exportEvidence}>Export evidence (JSON)</button></div>
          {section("Listings", data.listings, (r) => r.item.title, (r) => `${r.item.seller} · $${r.item.price} · ${r.item.condition}`)}
          {section("Accounts", data.accounts, (r) => `@${r.item.handle}`, (r) => `${r.item.displayName} · ${r.item.followers.toLocaleString()} followers${r.item.verified ? " · verified" : ""}`)}
        </>)}
      </section>
    </main>
  );
}
