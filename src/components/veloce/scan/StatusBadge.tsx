import Badge from "@/components/ui/Badge";
import { STATUS, statusOf } from "@/lib/qsearch/analytics";

const VARIANT = { vulnerable: "vulnerable", safe: "ready", other: "context" } as const;

/** A finding's classification in plain words. */
export default function StatusBadge({ classification, hoverBorder = false }: { classification: string; hoverBorder?: boolean }) {
  const status = statusOf(classification);
  return <Badge variant={VARIANT[status]} hoverBorder={hoverBorder}>{STATUS[status].label}</Badge>;
}
