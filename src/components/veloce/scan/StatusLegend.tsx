import { STATUS, type Status } from "@/lib/qsearch/analytics";

/** A colored square naming a status. Text keeps the text color; the square carries the status color. */
export function Swatch({ status }: { status: Status }) {
  return <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-sm ${STATUS[status].bg}`} />;
}

/** Names the chart colors. */
export default function StatusLegend({ statuses }: { statuses: Status[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
      {statuses.map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <Swatch status={s} />
          {STATUS[s].label}
        </li>
      ))}
    </ul>
  );
}
