const LEET: Record<string, string> = { "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "$": "s", "|": "l", "@": "a" };

/** Lowercase and undo common look-alike characters (0 for o, 1 for l). */
export function normalize(s: string): string {
  return s.toLowerCase().split("").map((c) => LEET[c] ?? c).join("");
}

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

export const tokens = (s: string) => s.split(/[^A-Za-z0-9$|@]+/).filter(Boolean);

/** A token that is meant to read as the brand but is spelled differently ("Aure1ia", "Kestrall"). */
export function lookalikeOf(token: string, brand: string): boolean {
  const t = token.toLowerCase(), b = brand.toLowerCase();
  if (t === b || t.length < 4) return false;
  if (normalize(token) === b) return true;
  return Math.abs(t.length - b.length) <= 2 && levenshtein(t, b) <= 2 && t[0] === b[0];
}
