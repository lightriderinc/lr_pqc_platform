import { COVERAGE } from "@/lib/qsearch/cbom";
import { breakdown } from "@/lib/qsearch/counts";
import { analyze, formatCount, percent, topRows, vulnerableCount } from "@/lib/qsearch/analytics";
import { useMemo, type ReactNode } from "react";
import ScanAlerts from "../ScanAlerts";
import type { ScanResult } from "../ScanConsole";
import BarChart from "./BarChart";
import ExposureDonut from "./ExposureDonut";
import type { FindingFilter } from "./findingFilter";
import Stat from "./Stat";

const TOP_ALGORITHMS = 6;
const ALL_OTHERS = "All others";

function Panel({ title, hint, center = false, children }: { title: string; hint?: string; center?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <h3 className="font-semibold text-gray-800">{title}</h3>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
      <div className={`mt-4 flex-1 ${center ? "flex items-center justify-center" : ""}`}>{children}</div>
    </div>
  );
}

/** The scan at a glance: the key numbers, the exposure, and what needs action first. */
export default function ScanOverview({
  result,
  at,
  actions,
  onSelect,
}: {
  result: ScanResult;
  at: Date;
  /** Shown at the top right, such as downloads. */
  actions?: ReactNode;
  /** Opens the findings behind an algorithm. */
  onSelect: (filter: FindingFilter) => void;
}) {
  const counts = useMemo(() => breakdown(result.findings), [result]);
  const data = useMemo(() => analyze(result.findings, { includeTests: true, now: at }), [result, at]);
  const vulnerable = vulnerableCount(data.counts);
  const { safe } = data.counts;

  return (
    <section aria-label="Scan overview" className="default-radius space-y-8 border-2 border-gray-50 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">{result.project}</h2>
          <p className="text-sm text-gray-500">
            Scanned{" "}
            <time dateTime={at.toISOString()}>
              {at.toLocaleDateString(undefined, { dateStyle: "medium" })},{" "}
              {at.toLocaleTimeString(undefined, { timeStyle: "short" })}
            </time>
          </p>
        </div>
        {actions}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat
          label="Cryptography found"
          value={formatCount(data.total)}
          sub={`In ${formatCount(result.files_scanned)} files scanned`}
        />
        <Stat
          label="Quantum-vulnerable"
          value={formatCount(vulnerable)}
          sub={`${percent(vulnerable, data.total)} of all found`}
          tone={vulnerable > 0 ? "bad" : "neutral"}
        />
        <Stat
          label="Quantum-safe"
          value={formatCount(safe)}
          sub={`${percent(safe, data.total)} of all found`}
          tone={safe > 0 ? "good" : "neutral"}
        />
        <Stat
          label="Critical"
          value={formatCount(data.counts.critical)}
          sub="Broken or exposed today"
          tone={data.counts.critical > 0 ? "bad" : "neutral"}
        />
        <Stat
          label="High"
          value={formatCount(data.counts.high)}
          sub="Quantum-vulnerable, high risk"
          tone={data.counts.high > 0 ? "warn" : "neutral"}
        />
        <Stat label="Files affected" value={formatCount(data.filesAffected)} sub={`Of ${formatCount(result.files_scanned)} scanned`} />
      </div>

      <ScanAlerts findings={result.findings} at={at} />

      {data.total > 0 && (
        <div className="grid gap-8 border-t border-gray-100 pt-6 lg:grid-cols-2 lg:gap-10">
          <Panel title="Cryptographic exposure" center>
            <ExposureDonut counts={data.counts} />
          </Panel>
          <Panel title="Algorithms found" hint="Select one to see where it is used.">
            <BarChart
              label="Findings by algorithm"
              layout="stacked"
              rows={topRows(data.algorithms, TOP_ALGORITHMS, ALL_OTHERS)}
              onSelect={(value) => onSelect({ kind: "algorithm", value })}
              isSelectable={(r) => r.name !== ALL_OTHERS}
            />
          </Panel>
        </div>
      )}

      <details className="text-xs text-gray-500">
        <summary className="cursor-pointer list-none hover:text-gray-700">
          <span className="underline decoration-gray-300 underline-offset-2">How these are counted</span>
        </summary>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>Each number is a line of code or a file, not a key.</li>
          {counts.comments > 0 && (
            <li>
              {formatCount(counts.comments)} {counts.comments === 1 ? "mention" : "mentions"} in comments or docs{" "}
              {counts.comments === 1 ? "is" : "are"} not counted. They are listed under Findings.
            </li>
          )}
          <li>{COVERAGE}</li>
        </ul>
      </details>
    </section>
  );
}
