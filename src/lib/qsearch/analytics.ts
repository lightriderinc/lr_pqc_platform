// Totals behind the scan's charts, worked out from the findings. Pure: runs in
// the browser. Mentions in comments and docs are left out, as in every total.

import { describeAlgorithm } from "./algorithms";
import { fixFor, type FixFinding } from "./fixes";
import { isComment, isTestPath } from "./tags";

export type Status = "vulnerable" | "safe" | "other";

/**
 * The platform's status colors, as the badges use them. Red and green alone
 * are hard to tell apart for some color-blind readers, so every chart names
 * its statuses in a legend or label too. Classes are listed whole so
 * Tailwind generates them.
 */
export const STATUS: Record<Status, { label: string; bg: string; stroke: string; ink: string }> = {
  vulnerable: { label: "Vulnerable", bg: "bg-red-600", stroke: "stroke-red-600", ink: "text-white" },
  safe: { label: "Quantum-safe", bg: "bg-green-500", stroke: "stroke-green-500", ink: "text-white" },
  other: { label: "Other", bg: "bg-gray-200", stroke: "stroke-gray-200", ink: "text-gray-900" },
};

export const STATUS_ORDER: Status[] = ["vulnerable", "safe", "other"];

export function statusOf(classification: string): Status {
  if (classification === "quantum-vulnerable") return "vulnerable";
  if (classification === "pqc-ready") return "safe";
  return "other";
}

const PURPOSES: Record<string, string> = {
  "digital signature": "Signatures",
  "digital signatures": "Signatures",
  "key establishment": "Key exchange",
  "key establishment / digital signature": "Key exchange and signatures",
  digest: "Hashing",
  "key material at rest": "Stored keys",
};

/** "digital signature" as "Signatures". */
export function purposeOf(service: string): string {
  const s = service.trim().toLowerCase();
  if (PURPOSES[s]) return PURPOSES[s];
  return s ? s[0].toUpperCase() + s.slice(1) : "Unspecified";
}

/** One name per algorithm, so "ML-KEM" and "ML-KEM (Kyber)" count together. */
export function familyOf(algorithm: string, service = ""): string {
  return describeAlgorithm(algorithm, service)?.family ?? algorithm;
}

const KEY_FILE = /\.(pem|crt|cer|der|key|pub|p12|pfx|jks|keystore)$/i;
const CONFIG_FILE = /(\.(ya?ml|toml|json|xml|cfg|conf|cnf|ini|tf|properties|gradle|env)|(^|\/)(sshd?_config|Dockerfile))$/i;
const DOC_FILE = /\.(md|txt|rst|adoc|html?)$/i;

/** What kind of file a finding is in. */
export function categoryOf(f: { asset: string; service: string }): string {
  const path = f.asset.replace(/\\/g, "/");
  if (/key material at rest/i.test(f.service) || KEY_FILE.test(path)) return "Certificates and keys";
  if (CONFIG_FILE.test(path)) return "Configuration";
  if (DOC_FILE.test(path)) return "Documentation";
  return "Source code";
}

export interface Countable extends FixFinding {
  risk: string;
}

export type Counts = Record<Status, number>;

const zero = (): Counts => ({ vulnerable: 0, safe: 0, other: 0 });

export interface Row {
  name: string;
  counts: Counts;
  total: number;
}

export type Priority = "Critical" | "High" | "Medium" | "Low";

export const PRIORITY_ORDER: Priority[] = ["Critical", "High", "Medium", "Low"];

/** One vulnerable algorithm in one use, with what replaces it. */
export interface PriorityRow {
  algorithm: string;
  purpose: string;
  replacement: string;
  priority: Priority;
  count: number;
}

export interface Analytics {
  total: number;
  counts: Counts;
  /** Files with at least one vulnerable finding. */
  filesAffected: number;
  algorithms: Row[];
  purposes: Row[];
  categories: Row[];
  /** Files ranked by vulnerable findings. */
  files: Row[];
  priorities: PriorityRow[];
}

/** What to move to, in a few words. */
function replacementFor(f: Countable): string {
  if (/key material at rest/i.test(f.service)) return "A new key, kept out of the code";
  const primitive = describeAlgorithm(f.algorithm, f.service, f)?.primitive;
  if (primitive === "hash") return "SHA-256 or SHA-3";
  if (primitive === "block-cipher" || primitive === "stream-cipher") return "AES-256-GCM";
  if (primitive === "signature") return "ML-DSA";
  if (primitive === "kem" || primitive === "key-agree") return "ML-KEM";
  const purpose = purposeOf(f.service);
  if (purpose === "Signatures") return "ML-DSA";
  if (purpose === "Key exchange") return "ML-KEM";
  return "ML-KEM and ML-DSA";
}

/** Broken or exposed today comes first; then the scanner's own risk. */
function priorityOf(f: Countable, now: Date): Priority {
  if (fixFor(f, now)?.group === "now") return "Critical";
  const risk = f.risk.toLowerCase();
  if (risk === "high") return "High";
  if (risk === "medium") return "Medium";
  return "Low";
}

function ranked(map: Map<string, Counts>, by: (r: Row) => number): Row[] {
  return [...map.entries()]
    .map(([name, counts]) => ({ name, counts, total: counts.vulnerable + counts.safe + counts.other }))
    .sort((a, b) => by(b) - by(a) || b.total - a.total || a.name.localeCompare(b.name));
}

function add(map: Map<string, Counts>, key: string, status: Status) {
  const c = map.get(key) ?? zero();
  c[status] += 1;
  map.set(key, c);
}

export function analyze(findings: Countable[], options: { includeTests: boolean; now: Date }): Analytics {
  const counted = findings.filter((f) => !isComment(f) && (options.includeTests || !isTestPath(f.asset)));
  const counts = zero();
  const algorithms = new Map<string, Counts>();
  const purposes = new Map<string, Counts>();
  const categories = new Map<string, Counts>();
  const files = new Map<string, Counts>();
  const priorities = new Map<string, PriorityRow>();

  for (const f of counted) {
    const status = statusOf(f.classification);
    const family = familyOf(f.algorithm, f.service);
    const purpose = purposeOf(f.service);
    counts[status] += 1;
    add(algorithms, family, status);
    add(purposes, purpose, status);
    add(categories, categoryOf(f), status);
    if (status !== "vulnerable") continue;
    add(files, f.asset, status);

    const key = `${family}\u0000${purpose}`;
    const priority = priorityOf(f, options.now);
    const row = priorities.get(key);
    if (!row) {
      priorities.set(key, { algorithm: family, purpose, replacement: replacementFor(f), priority, count: 1 });
    } else {
      row.count += 1;
      if (PRIORITY_ORDER.indexOf(priority) < PRIORITY_ORDER.indexOf(row.priority)) row.priority = priority;
    }
  }

  return {
    total: counted.length,
    counts,
    filesAffected: files.size,
    algorithms: ranked(algorithms, (r) => r.total),
    purposes: ranked(purposes, (r) => r.total),
    categories: ranked(categories, (r) => r.total),
    files: ranked(files, (r) => r.counts.vulnerable),
    priorities: [...priorities.values()].sort(
      (a, b) =>
        PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) ||
        b.count - a.count ||
        a.algorithm.localeCompare(b.algorithm),
    ),
  };
}

/** The first `n` rows, with the rest folded into one row named `otherName`. */
export function topRows(rows: Row[], n: number, otherName: string): Row[] {
  if (rows.length <= n + 1) return rows;
  const rest = rows.slice(n).reduce(
    (acc, r) => {
      for (const s of STATUS_ORDER) acc.counts[s] += r.counts[s];
      acc.total += r.total;
      return acc;
    },
    { name: otherName, counts: zero(), total: 0 } as Row,
  );
  return [...rows.slice(0, n), rest];
}

/** "1,298". */
export const formatCount = (n: number) => n.toLocaleString();

/** Share as a whole percent, never rounding a non-zero part down to 0%. */
export function percent(part: number, whole: number): string {
  if (!whole || !part) return "0%";
  const p = (part / whole) * 100;
  return p < 1 ? "<1%" : `${Math.round(p)}%`;
}
