import Badge from "@/components/ui/Badge";
import { classificationOf } from "@/lib/qsearch/analytics";

const BADGE = {
  vulnerable: { variant: "vulnerable", label: "Vulnerable" },
  safe: { variant: "ready", label: "Quantum-safe" },
  other: { variant: "context", label: "Other" },
} as const;

/** A finding's classification in plain words. */
export default function StatusBadge({ classification, hoverBorder = false }: { classification: string; hoverBorder?: boolean }) {
  const { variant, label } = BADGE[classificationOf(classification)];
  return (
    <Badge variant={variant} hoverBorder={hoverBorder}>
      {label}
    </Badge>
  );
}
