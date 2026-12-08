import { categoryOf, familyOf, purposeOf } from "@/lib/qsearch/analytics";

/**
 * A chart row the findings list can be narrowed to. An algorithm can be
 * narrowed further to one use, as the priority table does.
 */
export type FindingFilter =
  | { kind: "algorithm"; value: string; purpose?: string }
  | { kind: "purpose" | "category" | "file"; value: string };

export const FILTER_LABEL: Record<FindingFilter["kind"], string> = {
  algorithm: "Algorithm",
  purpose: "Used for",
  category: "Found in",
  file: "File",
};

/** "RSA, Signatures". */
export const filterText = (filter: FindingFilter) =>
  filter.kind === "algorithm" && filter.purpose ? `${filter.value}, ${filter.purpose}` : filter.value;

export function matchesFilter(
  f: { algorithm: string; service: string; asset: string },
  filter: FindingFilter | null,
): boolean {
  if (!filter) return true;
  switch (filter.kind) {
    case "algorithm":
      return familyOf(f.algorithm, f.service) === filter.value && (!filter.purpose || purposeOf(f.service) === filter.purpose);
    case "purpose":
      return purposeOf(f.service) === filter.value;
    case "category":
      return categoryOf(f) === filter.value;
    case "file":
      return f.asset === filter.value;
  }
}
