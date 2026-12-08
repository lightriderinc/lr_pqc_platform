"use client";

import Badge from "@/components/ui/Badge";
import LRButton from "@/components/ui/LRButton";
import TableShell from "@/components/ui/TableShell";
import { PRIORITY_ORDER, formatCount, priorityOf } from "@/lib/qsearch/analytics";
import { keyLabel } from "@/lib/qsearch/algorithms";
import { locationOf } from "@/lib/qsearch/counts";
import { TAGS, isComment, isTestPath, tagsOf } from "@/lib/qsearch/tags";
import { useMemo, useState } from "react";
import { MdArrowBack, MdArrowDownward, MdArrowForward, MdArrowUpward, MdClose, MdSearch, MdUnfoldMore } from "react-icons/md";
import type { ScanResult } from "../ScanConsole";
import { FILTER_LABEL, filterText, matchesFilter, type FindingFilter } from "./findingFilter";
import PriorityBadge from "./PriorityBadge";
import StatusBadge from "./StatusBadge";

type Finding = ScanResult["findings"][number];

const PAGE_SIZE = 50;

type SortKey = "classification" | "priority";
type SortDir = "asc" | "desc";

const CLASSIFICATION_RANK: Record<string, number> = { "quantum-vulnerable": 0, "pqc-ready": 1 };

/** Sort position: most urgent first, findings with no priority last. */
function rankOf(key: SortKey, f: Finding, at: Date): number {
  if (key === "classification") return CLASSIFICATION_RANK[f.classification] ?? 2;
  const p = priorityOf(f, at);
  return p ? PRIORITY_ORDER.indexOf(p) : PRIORITY_ORDER.length;
}

function SortableHeader({
  label,
  sortKey,
  active,
  dir,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  active: SortKey | null;
  dir: SortDir;
  onSort: (key: SortKey) => void;
}) {
  const isActive = active === sortKey;
  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      aria-label={isActive ? `${label}, sorted ${dir === "asc" ? "ascending" : "descending"}` : `Sort by ${label}`}
      className="flex cursor-pointer items-center gap-1 font-medium text-gray-700 hover:text-gray-900"
    >
      {label}
      {!isActive ? (
        <MdUnfoldMore aria-hidden="true" className="text-gray-400" />
      ) : dir === "asc" ? (
        <MdArrowUpward aria-hidden="true" />
      ) : (
        <MdArrowDownward aria-hidden="true" />
      )}
    </button>
  );
}

/** Every finding, searchable, with filters set here or from a chart. */
export default function FindingsTable({
  findings,
  at,
  filter,
  onClearFilter,
  onOpen,
}: {
  findings: Finding[];
  at: Date;
  filter: FindingFilter | null;
  onClearFilter: () => void;
  onOpen: (finding: Finding) => void;
}) {
  const [query, setQuery] = useState("");
  const [hideTests, setHideTests] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(0);

  const testCount = useMemo(() => findings.filter((f) => isTestPath(f.asset)).length, [findings]);
  const commentCount = useMemo(() => findings.filter(isComment).length, [findings]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = findings.filter(
      (f) =>
        (showComments || !isComment(f)) &&
        !(hideTests && isTestPath(f.asset)) &&
        matchesFilter(f, filter) &&
        (!q || f.algorithm.toLowerCase().includes(q) || f.asset.toLowerCase().includes(q)),
    );
    if (!sortKey) return list;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => dir * (rankOf(sortKey, a, at) - rankOf(sortKey, b, at)));
  }, [findings, query, showComments, hideTests, filter, sortKey, sortDir, at]);

  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  // A narrower list can leave the page past its end.
  const current = Math.min(page, totalPages - 1);
  const rows = shown.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  function toggleSort(key: SortKey) {
    setPage(0);
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("asc");
    } else if (sortDir === "asc") {
      setSortDir("desc");
    } else {
      setSortKey(null);
    }
  }

  const cell = "border-b border-gray-100 px-4 py-3";

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <MdSearch aria-hidden="true" className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Search algorithm or file"
            aria-label="Search findings by algorithm or file"
            className="default-radius w-full border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-gray-800 focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)]"
          />
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-700">
          {testCount > 0 && (
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={hideTests}
                onChange={(e) => {
                  setHideTests(e.target.checked);
                  setPage(0);
                }}
              />
              Hide test files
            </label>
          )}
          {commentCount > 0 && (
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={showComments}
                onChange={(e) => {
                  setShowComments(e.target.checked);
                  setPage(0);
                }}
              />
              Show mentions in comments ({formatCount(commentCount)})
            </label>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
        <span aria-live="polite">
          {shown.length === findings.length
            ? `${formatCount(shown.length)} findings`
            : `${formatCount(shown.length)} of ${formatCount(findings.length)} findings`}
        </span>
        {filter && (
          <span className="default-radius flex max-w-full items-center gap-1 border border-gray-200 bg-white py-0.5 pr-1 pl-2.5 text-gray-700">
            <span className="truncate">
              <span className="text-gray-500">{FILTER_LABEL[filter.kind]}: </span>
              <span className={filter.kind === "file" ? "font-mono text-xs" : ""}>{filterText(filter)}</span>
            </span>
            <button
              type="button"
              onClick={onClearFilter}
              aria-label="Clear filter"
              className="cursor-pointer rounded p-0.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
            >
              <MdClose />
            </button>
          </span>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="default-radius border-2 border-gray-50 bg-white py-10 text-center text-sm text-gray-500">
          {findings.length === 0 ? "No findings." : "No findings match."}
        </p>
      ) : (
        <TableShell
          columns={[
            "Algorithm",
            <SortableHeader key="c" label="Status" sortKey="classification" active={sortKey} dir={sortDir} onSort={toggleSort} />,
            <SortableHeader key="p" label="Priority" sortKey="priority" active={sortKey} dir={sortDir} onSort={toggleSort} />,
            "Key size",
            "Location",
            "Notes",
          ]}
          columnWidths={["min-w-[140px]", "min-w-[140px]", "min-w-[90px]", "min-w-[110px]", "min-w-[220px]", "min-w-[140px]"]}
        >
          {rows.map((f, i) => (
            <tr
              key={`${f.asset}-${f.evidence}-${f.algorithm}-${i}`}
              className="group cursor-pointer transition-colors hover:bg-gray-50"
              onClick={() => onOpen(f)}
            >
              <td className={`${cell} text-sm whitespace-nowrap text-gray-800`}>
                {/* A real button, so details open from the keyboard too. */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(f);
                  }}
                  aria-label={`Details for ${f.algorithm} in ${f.asset}`}
                  className="cursor-pointer text-left font-medium hover:underline focus-visible:underline"
                >
                  {f.algorithm}
                </button>
              </td>
              <td className={cell}>
                <StatusBadge classification={f.classification} hoverBorder />
              </td>
              <td className={`${cell} text-sm text-gray-400`}>
                {(() => {
                  const p = priorityOf(f, at);
                  return p ? <PriorityBadge priority={p} hoverBorder /> : "—";
                })()}
              </td>
              <td className={`${cell} text-sm whitespace-nowrap text-gray-600`}>{keyLabel(f) ?? "—"}</td>
              <td className={`${cell} max-w-[320px] truncate font-mono text-xs text-gray-600`} title={locationOf(f)}>
                {locationOf(f)}
              </td>
              <td className={cell}>
                <div className="flex flex-wrap gap-1">
                  {tagsOf(f, at).map((t) => (
                    <Badge key={t} variant={TAGS[t].variant} hoverBorder>
                      {TAGS[t].label}
                    </Badge>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </TableShell>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>
            {formatCount(current * PAGE_SIZE + 1)}–{formatCount(Math.min((current + 1) * PAGE_SIZE, shown.length))} of{" "}
            {formatCount(shown.length)}
          </span>
          <div className="flex items-center gap-3">
            <LRButton
              variant="secondary-outline"
              aria-label="Previous page"
              onClick={() => setPage(Math.max(0, current - 1))}
              disabled={current === 0}
            >
              <MdArrowBack />
            </LRButton>
            <span>
              {current + 1} / {totalPages}
            </span>
            <LRButton
              variant="secondary-outline"
              aria-label="Next page"
              onClick={() => setPage(Math.min(totalPages - 1, current + 1))}
              disabled={current === totalPages - 1}
            >
              <MdArrowForward />
            </LRButton>
          </div>
        </div>
      )}
    </div>
  );
}
