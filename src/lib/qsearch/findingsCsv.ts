// The Findings (CSV) download, written from the same findings and rules the
// page uses, so a spreadsheet filtered on counted_in_totals = yes gives the
// page's numbers. Pure: runs in the browser.

import { keyLabel } from "./algorithms";
import { locationOf } from "./counts";
import { isComment, isNameOnly, isPrivateKey, isTestPath } from "./tags";

interface CsvFinding {
  algorithm: string;
  classification: string;
  risk: string;
  asset: string;
  evidence: string;
  detail: string;
  service: string;
  provenance: string;
  confidence: string;
  keyBits?: number | null;
  parameterSet?: string | null;
}

const COLUMNS = [
  "file",
  "line",
  "algorithm",
  "key_size",
  "service",
  "classification",
  "risk",
  "counted_in_totals",
  "comment_or_message",
  "test_file",
  "name_only",
  "private_key",
  "evidence",
  "provenance",
  "confidence",
  "matched_text",
] as const;

/**
 * One CSV field. Quoted when needed, and a value a spreadsheet would run as a
 * formula (starting with =, +, -, @, tab or carriage return) is prefixed with
 * an apostrophe, so scanned code can never execute when the file is opened.
 */
export function csvField(value: string | number | null | undefined): string {
  let s = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const yes = (b: boolean) => (b ? "yes" : "no");

export function findingsCsv(findings: CsvFinding[]): string {
  const rows = findings.map((f) => {
    const at = locationOf(f);
    const line = at === f.asset ? "" : at.slice(f.asset.length + 1);
    const comment = isComment(f);
    return [
      f.asset,
      line,
      f.algorithm,
      keyLabel(f) ?? "",
      f.service,
      f.classification,
      f.risk,
      yes(!comment),
      yes(comment),
      yes(isTestPath(f.asset)),
      yes(isNameOnly(f)),
      yes(isPrivateKey(f)),
      f.evidence,
      f.provenance,
      f.confidence,
      // Already redacted on the server: secrets on the line are shown as [hidden].
      f.detail.replace(/^pattern "[^"]*"(?: \([a-z ]+\))?: ?/, ""),
    ];
  });
  // Counted findings first, in the page's order; comments, documentation and messages last.
  const order = rows.map((r, i) => ({ r, i })).sort((a, b) => (a.r[7] === b.r[7] ? a.i - b.i : a.r[7] === "yes" ? -1 : 1));
  // A byte-order mark so Excel opens the file as UTF-8.
  return "\uFEFF" + [COLUMNS.join(","), ...order.map(({ r }) => r.map(csvField).join(","))].join("\r\n") + "\r\n";
}
