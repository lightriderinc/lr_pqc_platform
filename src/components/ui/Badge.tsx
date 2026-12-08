import type { ReactNode } from "react";

// Small pill/tag for classifications, statuses, and "no live data" markers.
// Variants map Veloce's classification colors onto the PQC brand palette.

export type BadgeVariant =
  | "neutral"
  | "vulnerable"
  | "ready"
  | "context"
  | "warn"
  | "high";

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "border-gray-200 text-gray-500 bg-gray-50",
  vulnerable: "border-red-50 text-red-600 bg-red-50",
  ready: "border-green-50 text-green-700 bg-green-50",
  context: "border-gray-50 text-gray-500 bg-gray-50",
  warn: "border-amber-50 text-amber-700 bg-amber-50",
  high: "border-orange-50 text-orange-700 bg-orange-50",
};

// For tags in hoverable rows (the row carries `group`), as on the cloud PQC
// page: the border matches the fill at rest and darkens while the row is
// hovered, so the tag stays distinct from the row's hover background.
const hoverBorderClasses: Record<BadgeVariant, string> = {
  neutral: "border border-white group-hover:border-gray-200",
  vulnerable: "border border-red-50 group-hover:border-red-300",
  ready: "border border-green-50 group-hover:border-green-400",
  context: "border border-gray-50 group-hover:border-gray-200",
  warn: "border border-transparent group-hover:border-amber-400",
  high: "border border-orange-50 group-hover:border-orange-400",
};

export default function Badge({
  children,
  variant = "neutral",
  hoverBorder = false,
  className = "",
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  /** Show a border while the surrounding `group` row is hovered. */
  hoverBorder?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`text-2xs px-2.5 py-0.5 rounded font-semibold uppercase tracking-wider transition-colors ${variantClasses[variant]} ${hoverBorder ? hoverBorderClasses[variant] : ""} ${className}`}
    >
      {children}
    </span>
  );
}
