// The executive summary download, written from the same numbers the page
// shows, so the two never disagree. Pure: runs in the browser.

import { COVERAGE } from "./cbom";
import { breakdown } from "./counts";
import { isComment, isExpired, isPrivateKey, isTestPath } from "./tags";

interface SummaryFinding {
  algorithm: string;
  classification: string;
  risk: string;
  asset: string;
  service: string;
  confidence: string;
  certificate?: { notValidAfter: string } | null;
}

interface SummaryScan {
  project: string;
  files_scanned: number;
  quantum_vulnerable: number;
  high_risk: number;
  pqc_ready: number;
  findings: SummaryFinding[];
}

export function executiveSummary(scan: SummaryScan, at: Date): string {
  const counts = breakdown(scan.findings);
  const counted = scan.findings.filter((f) => !isComment(f));
  const keyFiles = new Set(counted.filter(isPrivateKey).map((f) => f.asset));
  const keyFilesInTests = [...keyFiles].filter(isTestPath).length;
  const expired = counted.filter((f) => isExpired(f, at)).length;

  const byAlgorithm = new Map<string, number>();
  for (const f of counted) {
    if (f.classification === "quantum-vulnerable") byAlgorithm.set(f.algorithm, (byAlgorithm.get(f.algorithm) ?? 0) + 1);
  }
  const top = [...byAlgorithm].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);

  const lines = [
    "qSearch executive summary",
    "Light Rider Inc",
    "",
    `Project: ${scan.project}`,
    `Scanned: ${at.toISOString().slice(0, 10)}`,
    "",
    `Files scanned: ${scan.files_scanned}`,
    `Quantum-vulnerable or broken: ${scan.quantum_vulnerable} (${counts.vulnerableInTests} in test files, ${scan.quantum_vulnerable - counts.vulnerableInTests} in other code)`,
    `High risk: ${scan.high_risk}`,
    `Post-quantum ready: ${scan.pqc_ready}`,
    ...(counts.comments > 0 ? [`Mentions in comments, docs or test names (not counted): ${counts.comments}`] : []),
    "",
    "Needs action today, without a quantum computer:",
    `  Files containing a private key: ${keyFiles.size}${keyFilesInTests ? ` (${keyFilesInTests} in test files)` : ""}`,
    `  Expired certificates: ${expired}`,
    "",
    ...(top.length
      ? ["Quantum-vulnerable or broken, by algorithm:", ...top.map(([name, n]) => `  ${String(n).padStart(5)}  ${name}`), ""]
      : []),
    "The fix plan download lists how to fix each finding, in order.",
    COVERAGE,
    "This summary supports planning. It is not a compliance assessment or certification.",
  ];
  return lines.join("\n") + "\n";
}
