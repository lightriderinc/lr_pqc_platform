import { STATUS, STATUS_ORDER, formatCount, percent, vulnerableCount, type Counts } from "@/lib/qsearch/analytics";
import { Swatch } from "./StatusLegend";

const SIZE = 200;
const STROKE = 26;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;
/** Surface gap between segments, along the ring. */
const GAP = 3;

/** All cryptography found, as a ring split by status, with the vulnerable share in the middle. */
export default function ExposureDonut({ counts }: { counts: Counts }) {
  const total = STATUS_ORDER.reduce((n, s) => n + counts[s], 0);
  const parts = STATUS_ORDER.filter((s) => counts[s] > 0);
  if (total === 0) return null;

  // Each segment starts where the ones before it end.
  const arcs = parts.map((s, i) => {
    const length = (counts[s] / total) * C;
    const offset = parts.slice(0, i).reduce((n, p) => n + (counts[p] / total) * C, 0);
    const drawn = parts.length > 1 ? Math.max(length - GAP, 1) : length;
    return { s, drawn, offset };
  });

  return (
    <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width={SIZE}
          height={SIZE}
          className="-rotate-90"
          role="img"
          aria-label={`All cryptography found, ${formatCount(total)}: ${parts
            .map((s) => `${STATUS[s].label} ${formatCount(counts[s])} (${percent(counts[s], total)})`)
            .join(", ")}.`}
        >
          {arcs.map(({ s, drawn, offset }) => (
            <circle
              key={s}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              fill="none"
              strokeWidth={STROKE}
              className={STATUS[s].stroke}
              strokeDasharray={`${drawn} ${C - drawn}`}
              strokeDashoffset={-offset}
            >
              <title>{`${STATUS[s].label}: ${formatCount(counts[s])} (${percent(counts[s], total)})`}</title>
            </circle>
          ))}
        </svg>
        <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-semibold text-gray-900">{percent(vulnerableCount(counts), total)}</span>
          <span className="text-sm text-gray-600">Vulnerable</span>
        </div>
      </div>

      <table className="w-full max-w-64 text-sm">
        <caption className="sr-only">All cryptography found, by status</caption>
        <tbody>
          {parts.map((s) => (
            <tr key={s} className="border-b border-gray-100 last:border-0">
              <th scope="row" className="py-2 text-left font-normal text-gray-700">
                <span className="flex items-center gap-2">
                  <Swatch status={s} />
                  {STATUS[s].label}
                </span>
              </th>
              <td className="py-2 pl-4 text-right font-medium text-gray-900 tabular-nums">{formatCount(counts[s])}</td>
              <td className="w-12 py-2 pl-3 text-right text-gray-500 tabular-nums">{percent(counts[s], total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
