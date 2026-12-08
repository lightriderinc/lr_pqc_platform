// Totals behind the scan's charts, worked out from the findings. Pure: runs in
// the browser. Mentions in comments and docs are left out, as in every total.

import { describeAlgorithm } from "./algorithms";
import { fixFor, type FixFinding } from "./fixes";
import { isComment, isTestPath } from "./tags";

/** A finding's classification, as a badge shows it. */
export type Classification = "vulnerable" | "safe" | "other";

export type Priority = "Critical" | "High" | "Medium" | "Low";

export const PRIORITY_ORDER: Priority[] = ["Critical", "High", "Medium", "Low"];

/**
 * What the charts draw. Vulnerable findings are split by priority, the same
 * Critical and High the "Replace first" table and the Findings tags show;
 * Medium and Low are drawn together.
 */
export type Status = "critical" | "high" | "lower" | "safe" | "other";

/**
 * Chart colors, matching the priority and status tags: Critical red, High
 * amber, quantum-safe green. Every chart names them in a legend too. Classes
 * are listed whole so Tailwind generates them.
 */
export const STATUS: Record<Status, { label: string; bg: string; stroke: string }> = {
  critical: { label: "Critical", bg: "bg-red-600", stroke: "stroke-red-600" },
  high: { label: "High", bg: "bg-[var(--brand-secondary)]", stroke: "stroke-[var(--brand-secondary)]" },
  lower: { label: "Medium or low", bg: "bg-gray-400", stroke: "stroke-gray-400" },
  safe: { label: "Quantum-safe", bg: "bg-green-500", stroke: "stroke-green-500" },
  other: { label: "Other", bg: "bg-gray-200", stroke: "stroke-gray-200" },
};

export const STATUS_ORDER: Status[] = ["critical", "high", "lower", "safe", "other"];

/** Every priority of vulnerable. */
export const VULNERABLE: Status[] = ["critical", "high", "lower"];

export const vulnerableCount = (c: Counts) => c.critical + c.high + c.lower;

export function classificationOf(classification: string): Classification {
  if (classification === "quantum-vulnerable") return "vulnerable";
  if (classification === "pqc-ready") return "safe";
  return "other";
}

/**
 * How urgent a vulnerable finding is: broken or exposed today is Critical,
 * then the scanner's own risk. Null for findings that need no replacing.
 */
export function priorityOf(
  f: FixFinding & { risk: string },
  now: Date,
): Priority | null {
  if (classificationOf(f.classification) !== "vulnerable") return null;
  if (fixFor(f, now)?.group === "now") return "Critical";
  const risk = f.risk.toLowerCase();
  if (risk === "high") return "High";
  if (risk === "medium") return "Medium";
  return "Low";
}

/** A finding's chart status. */
export function statusOf(f: FixFinding & { risk: string }, now: Date): Status {
  const priority = priorityOf(f, now);
  if (priority === "Critical") return "critical";
  if (priority === "High") return "high";
  if (priority) return "lower";
  return classificationOf(f.classification) === "safe" ? "safe" : "other";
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

const zero = (): Counts => ({ critical: 0, high: 0, lower: 0, safe: 0, other: 0 });

export interface Row {
  name: string;
  counts: Counts;
  total: number;
}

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

function ranked(map: Map<string, Counts>, by: (r: Row) => number): Row[] {
  return [...map.entries()]
    .map(([name, counts]) => ({ name, counts, total: STATUS_ORDER.reduce((n, s) => n + counts[s], 0) }))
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
    const status = statusOf(f, options.now);
    const family = familyOf(f.algorithm, f.service);
    const purpose = purposeOf(f.service);
    counts[status] += 1;
    add(algorithms, family, status);
    add(purposes, purpose, status);
    add(categories, categoryOf(f), status);
    if (!VULNERABLE.includes(status)) continue;
    add(files, f.asset, status);

    const key = `${family}\u0000${purpose}`;
    const priority = priorityOf(f, options.now)!;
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
    files: ranked(files, (r) => vulnerableCount(r.counts)),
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
