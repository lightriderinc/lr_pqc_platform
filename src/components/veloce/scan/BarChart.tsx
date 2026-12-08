import { STATUS, STATUS_ORDER, formatCount, type Row, type Status } from "@/lib/qsearch/analytics";
import type { ReactNode } from "react";
import SplitTooltip from "./SplitTooltip";

/**
 * Ranked horizontal bars, one row per item, each split by status. A row with
 * `onSelect` is a button that opens the matching findings. Hover or focus
 * shows the split; the total is printed at the bar's end.
 *
 * `layout="side"` puts the name beside the bar; `"stacked"` puts the name and
 * total above it, for narrow columns.
 */
export default function BarChart({
  rows,
  statuses = STATUS_ORDER,
  label,
  layout = "side",
  renderName = (name) => name,
  onSelect,
  isSelectable = () => true,
}: {
  rows: Row[];
  /** Which statuses are drawn, in this order from the baseline. */
  statuses?: Status[];
  /** What the chart shows, for screen readers. */
  label: string;
  layout?: "side" | "stacked";
  renderName?: (name: string) => ReactNode;
  onSelect?: (name: string) => void;
  isSelectable?: (row: Row) => boolean;
}) {
  const valueOf = (r: Row) => statuses.reduce((n, s) => n + r.counts[s], 0);
  const max = Math.max(1, ...rows.map(valueOf));

  return (
    <ul aria-label={label} className={layout === "stacked" ? "space-y-1" : "space-y-0.5"}>
      {rows.map((row) => {
        const value = valueOf(row);
        const parts = statuses.filter((s) => row.counts[s] > 0);
        const split = parts.length > 1 ? ` (${parts.map((s) => `${formatCount(row.counts[s])} ${STATUS[s].label.toLowerCase()}`).join(", ")})` : "";
        const selectable = !!onSelect && isSelectable(row);

        const name = (
          <span className="min-w-0 truncate text-left text-sm text-gray-700" title={row.name}>
            {renderName(row.name)}
          </span>
        );
        const total = <span className="text-right text-sm font-medium text-gray-800 tabular-nums">{formatCount(value)}</span>;
        const bar = (
          <span className="relative flex h-2.5 items-center gap-0.5" style={{ width: `${(value / max) * 100}%` }}>
            {parts.map((s, i) => (
              <span
                key={s}
                className={`h-full min-w-1 ${STATUS[s].bg} ${i === parts.length - 1 ? "rounded-r" : ""}`}
                style={{ flexGrow: row.counts[s], flexBasis: 0 }}
              />
            ))}
            <SplitTooltip counts={row.counts} statuses={statuses} />
          </span>
        );

        const content =
          layout === "stacked" ? (
            <>
              <span className="flex items-baseline justify-between gap-3">
                {name}
                {total}
              </span>
              <span className="mt-1.5 block">{bar}</span>
            </>
          ) : (
            <>
              {name}
              {bar}
              {total}
            </>
          );

        const box =
          layout === "stacked"
            ? "group block w-full rounded px-2 py-1.5"
            : "group grid w-full grid-cols-[minmax(0,9rem)_minmax(0,1fr)_3.5rem] items-center gap-3 rounded px-2 py-1.5 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_4rem]";
        const name_ = `${row.name}: ${formatCount(value)}${split}`;

        return (
          <li key={row.name}>
            {selectable ? (
              <button
                type="button"
                onClick={() => onSelect!(row.name)}
                aria-label={`${name_}. Show these findings.`}
                className={`${box} cursor-pointer transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]`}
              >
                {content}
              </button>
            ) : (
              <div tabIndex={0} aria-label={name_} className={`${box} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-300`}>
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
