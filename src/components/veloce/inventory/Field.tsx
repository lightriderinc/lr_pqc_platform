import type { ReactNode } from "react";

export const inputClass =
  "default-radius w-full border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)] disabled:bg-gray-50 disabled:text-gray-400";

/**
 * A labelled form field. `item` is the M-23-02 data item number, shown small
 * so the form can be checked against the official list.
 */
export default function Field({
  label,
  item,
  optional = false,
  required = false,
  hint,
  className = "",
  children,
}: {
  label: string;
  item?: string;
  optional?: boolean;
  /** Needed for a complete inventory: marked with a red asterisk. */
  required?: boolean;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-gray-700">
          {label}
          {required && (
            <span className="ml-0.5 text-red-600" aria-hidden="true">
              *
            </span>
          )}
          {required && <span className="sr-only"> (required)</span>}
          {optional && <span className="ml-1.5 font-normal text-gray-400">Optional</span>}
        </span>
        {item && <span className="shrink-0 text-xs text-gray-400">Item {item}</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-gray-500">{hint}</span>}
    </label>
  );
}
