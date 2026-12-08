import { STATUS, formatCount, type Counts, type Status } from "@/lib/qsearch/analytics";

/**
 * A bar's split by status, shown when its row (a `group`) is hovered or
 * focused. The numbers are also in the findings, so nothing depends on it.
 */
export default function SplitTooltip({ counts, statuses }: { counts: Counts; statuses: Status[] }) {
  const parts = statuses.filter((s) => counts[s] > 0);
  return (
    <span
      role="presentation"
      className="pointer-events-none absolute bottom-full left-0 z-10 mb-2 hidden rounded border border-gray-100 bg-white px-2.5 py-1.5 text-xs whitespace-nowrap shadow-md group-hover:block group-focus-visible:block"
    >
      {parts.map((s) => (
        <span key={s} className="flex items-center gap-2">
          <span aria-hidden="true" className={`h-0.5 w-3 ${STATUS[s].bg}`} />
          <strong className="font-semibold text-gray-900 tabular-nums">{formatCount(counts[s])}</strong>
          <span className="text-gray-500">{STATUS[s].label}</span>
        </span>
      ))}
    </span>
  );
}
