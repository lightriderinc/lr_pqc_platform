import type { ExcludedRow } from "@/lib/qsearch/inventory";
import { MdUndo } from "react-icons/md";

/** What was set aside and why, each with a way back. */
export default function ExcludedList({
  rows,
  onRestore,
}: {
  rows: ExcludedRow[];
  onRestore: (kind: "row" | "file", target: string) => void;
}) {
  if (rows.length === 0) return null;
  return (
    <details className="group">
      <summary className="cursor-pointer list-none text-sm text-gray-600 hover:text-gray-900">
        <span className="underline decoration-gray-300 underline-offset-2">
          {rows.length} excluded
        </span>
      </summary>
      <ul className="mt-2 divide-y divide-gray-100 text-sm">
        {rows.map((r) => {
          const kind = r.key.startsWith("file:") ? "file" : "row";
          const target = kind === "file" ? r.key.slice("file:".length) : r.key;
          return (
            <li key={r.key} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="min-w-0 text-gray-700">
                {kind === "file" ? (
                  <span className="font-mono text-xs break-all">{target}</span>
                ) : (
                  `${r.algorithm}, ${r.service}, ${r.keyLength}`
                )}
                <span className="block text-xs text-gray-500">
                  {r.occurrences} {r.occurrences === 1 ? "finding" : "findings"} · {r.reason}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onRestore(kind, target)}
                className="default-radius flex cursor-pointer items-center gap-1 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              >
                <MdUndo aria-hidden="true" />
                Restore
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
