import type { ReactNode } from "react";

export type StatTone = "neutral" | "bad" | "good" | "warn";

/** The same status colors the badges use, on the value only. */
const TONE: Record<StatTone, string> = {
  neutral: "text-gray-900",
  bad: "text-red-600",
  good: "text-green-700",
  warn: "text-[var(--brand-tertiary)]",
};

/** A labelled number. */
export default function Stat({
  label,
  value,
  sub,
  tone = "neutral",
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  tone?: StatTone;
}) {
  return (
    <div className="default-radius border border-gray-100 bg-white px-4 py-3">
      <p className="text-sm text-gray-600">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${TONE[tone]}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
    </div>
  );
}
