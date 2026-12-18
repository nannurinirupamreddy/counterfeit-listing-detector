// Evidence capture: a frozen copy of what was flagged, why, and when, with a SHA-256
// fingerprint so any later edit to the record can be detected.
import { createHash } from "node:crypto";
import type { Evidence, Result, Signal } from "./types";

function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable((v as any)[k])}`).join(",")}}`;
  return JSON.stringify(v);
}

const digest = (e: Omit<Evidence, "sha256">) => createHash("sha256").update(stable(e)).digest("hex");

export function captureEvidence(kind: Evidence["kind"], item: { id: string } & Record<string, unknown>, signals: Signal[], capturedAt = new Date().toISOString()): Evidence {
  const base = { itemId: item.id, kind, capturedAt, snapshot: { ...item }, signals: signals.map((s) => ({ ...s })) };
  return { ...base, sha256: digest(base) };
}

export function verifyEvidence(e: Evidence): boolean {
  const { sha256, ...rest } = e;
  return digest(rest) === sha256;
}

export function withEvidence<T extends { id: string }>(kind: Evidence["kind"], r: Result<T>, capturedAt?: string): Result<T> {
  return r.flagged ? { ...r, evidence: captureEvidence(kind, r.item as any, r.signals, capturedAt) } : r;
}
