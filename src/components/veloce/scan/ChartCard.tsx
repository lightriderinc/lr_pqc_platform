import type { ReactNode } from "react";

/** A titled box for one chart. */
export default function ChartCard({
  title,
  hint,
  children,
  className = "",
}: {
  title: string;
  /** One short line under the title. */
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`default-radius border-2 border-gray-50 bg-white p-4 sm:p-5 ${className}`}>
      <h3 className="font-semibold text-gray-800">{title}</h3>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
