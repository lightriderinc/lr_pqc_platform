import Badge from "@/components/ui/Badge";
import { formatCount, type Priority, type PriorityRow } from "@/lib/qsearch/analytics";
import { MdArrowForward } from "react-icons/md";

const VARIANT: Record<Priority, "vulnerable" | "warn" | "neutral" | "context"> = {
  Critical: "vulnerable",
  High: "warn",
  Medium: "neutral",
  Low: "context",
};

const cell = "border-b border-gray-100 px-4 py-3";

/** Each vulnerable algorithm in each use, what replaces it, and how urgent it is. */
export default function PriorityTable({
  rows,
  onSelect,
}: {
  rows: PriorityRow[];
  /** Opens the findings for a row. */
  onSelect: (row: PriorityRow) => void;
}) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-gray-500">Nothing vulnerable to replace.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs text-gray-500">
            <th scope="col" className="border-b border-gray-100 px-4 pb-2 font-medium">Algorithm</th>
            <th scope="col" className="border-b border-gray-100 px-4 pb-2 font-medium">Replace with</th>
            <th scope="col" className="border-b border-gray-100 px-4 pb-2 text-right font-medium">Findings</th>
            <th scope="col" className="border-b border-gray-100 px-4 pb-2 font-medium">Priority</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={`${r.algorithm}-${r.purpose}`}
              onClick={() => onSelect(r)}
              className="group cursor-pointer transition-colors hover:bg-gray-50"
            >
              <td className={cell}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(r);
                  }}
                  aria-label={`${r.algorithm}, ${r.purpose}: ${formatCount(r.count)} findings. Show them.`}
                  className="cursor-pointer text-left focus-visible:underline focus-visible:outline-none"
                >
                  <span className="block font-medium text-gray-800 group-hover:underline">{r.algorithm}</span>
                  <span className="block text-xs text-gray-500">{r.purpose}</span>
                </button>
              </td>
              <td className={`${cell} text-gray-700`}>
                <span className="flex items-center gap-2">
                  <MdArrowForward aria-hidden="true" className="shrink-0 text-gray-400" />
                  {r.replacement}
                </span>
              </td>
              <td className={`${cell} text-right font-medium text-gray-800 tabular-nums`}>{formatCount(r.count)}</td>
              <td className={cell}>
                <Badge variant={VARIANT[r.priority]} hoverBorder>{r.priority}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
