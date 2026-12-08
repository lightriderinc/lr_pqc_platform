// How the summary numbers relate, worked out from the findings themselves so
// the page can say what each number counts. Pure: runs in the browser.

import { isComment, isTestPath } from "./tags";

interface Countable {
  classification: string;
  asset: string;
  confidence: string;
  service: string;
}

export interface Breakdown {
  /** Everything qSearch matched, comments included. */
  total: number;
  /** Mentions in comments, documentation and messages: left out of every total. */
  comments: number;
  /** Quantum-vulnerable or broken, in code and files (the headline number). */
  vulnerable: number;
  /** Of those, how many are in test files or test data. */
  vulnerableInTests: number;
}

export function breakdown(findings: Countable[]): Breakdown {
  const counted = findings.filter((f) => !isComment(f));
  const vulnerable = counted.filter((f) => f.classification === "quantum-vulnerable");
  return {
    total: findings.length,
    comments: findings.length - counted.length,
    vulnerable: vulnerable.length,
    vulnerableInTests: vulnerable.filter((f) => isTestPath(f.asset)).length,
  };
}

/** "file.js:42" from a finding whose evidence names a line in the same file; otherwise the file. */
export function locationOf(f: { asset: string; evidence: string }): string {
  const m = /^(.+):(\d+)$/.exec(f.evidence);
  return m && m[1] === f.asset ? `${f.asset}:${m[2]}` : f.asset;
}
