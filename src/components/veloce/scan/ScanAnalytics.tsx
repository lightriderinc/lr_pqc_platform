"use client";

import { STATUS_ORDER, VULNERABLE, analyze, formatCount, type Countable } from "@/lib/qsearch/analytics";
import { isComment, isTestPath } from "@/lib/qsearch/tags";
import { useMemo, useState } from "react";
import BarChart from "./BarChart";
import ChartCard from "./ChartCard";
import type { FindingFilter } from "./findingFilter";
import PriorityTable from "./PriorityTable";
import StatusLegend from "./StatusLegend";

const TOP_FILES = 8;

/** "src/lib/keys.ts" as the file name, with its folder underneath. */
function FileName({ path }: { path: string }) {
  const clean = path.replace(/\\/g, "/").replace(/^\.\//, "");
  const cut = clean.lastIndexOf("/");
  return (
    <span className="block min-w-0">
      <span className="block truncate font-mono text-xs text-gray-800">{clean.slice(cut + 1)}</span>
      {cut > 0 && <span className="block truncate font-mono text-[11px] text-gray-500">{clean.slice(0, cut)}</span>}
    </span>
  );
}

/** Where the cryptography is, what it does, and what to replace first. */
export default function ScanAnalytics({
  findings,
  at,
  onSelect,
}: {
  findings: Countable[];
  at: Date;
  /** Opens the findings behind a chart row. */
  onSelect: (filter: FindingFilter) => void;
}) {
  const [includeTests, setIncludeTests] = useState(true);
  const data = useMemo(() => analyze(findings, { includeTests, now: at }), [findings, includeTests, at]);
  const hasTests = useMemo(() => findings.some((f) => !isComment(f) && isTestPath(f.asset)), [findings]);

  const files = data.files.slice(0, TOP_FILES);
  const present = STATUS_ORDER.filter((s) => data.counts[s] > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {hasTests ? (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={includeTests} onChange={(e) => setIncludeTests(e.target.checked)} />
            Include test files
          </label>
        ) : (
          <span />
        )}
        <StatusLegend statuses={present} />
      </div>

      {data.total === 0 ? (
        <p className="default-radius border-2 border-gray-50 bg-white px-4 py-10 text-center text-sm text-gray-500">
          Nothing to chart{includeTests ? "." : " outside test files."}
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard
            title="Replace first"
            hint="Vulnerable algorithms by use, most urgent first. Select a row to see where."
            className="lg:col-span-2"
          >
            <PriorityTable rows={data.priorities} onSelect={(r) => onSelect({ kind: "algorithm", value: r.algorithm, purpose: r.purpose })} />
          </ChartCard>

          <ChartCard title="Where it was found">
            <BarChart
              label="Findings by kind of file"
              rows={data.categories}
              onSelect={(value) => onSelect({ kind: "category", value })}
            />
          </ChartCard>

          <ChartCard title="What it is used for">
            <BarChart
              label="Findings by purpose"
              rows={data.purposes}
              onSelect={(value) => onSelect({ kind: "purpose", value })}
            />
          </ChartCard>

          {files.length > 0 && (
            <ChartCard
              title="Files with the most vulnerable code"
              hint={
                data.filesAffected > TOP_FILES
                  ? `Top ${TOP_FILES} of ${formatCount(data.filesAffected)} affected files.`
                  : undefined
              }
              className="lg:col-span-2"
            >
              <BarChart
                label="Vulnerable findings by file"
                rows={files}
                statuses={VULNERABLE}
                renderName={(name) => <FileName path={name} />}
                onSelect={(value) => onSelect({ kind: "file", value })}
              />
            </ChartCard>
          )}
        </div>
      )}
    </div>
  );
}
