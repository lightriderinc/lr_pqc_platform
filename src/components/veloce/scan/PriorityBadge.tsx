import Badge from "@/components/ui/Badge";
import type { Priority } from "@/lib/qsearch/analytics";

/** Same colors as the charts: Critical red, High orange, Medium and Low gray. */
const VARIANT: Record<Priority, "vulnerable" | "high" | "neutral" | "context"> = {
  Critical: "vulnerable",
  High: "high",
  Medium: "neutral",
  Low: "context",
};

/** How urgent a vulnerable finding is. */
export default function PriorityBadge({ priority, hoverBorder = false }: { priority: Priority; hoverBorder?: boolean }) {
  return (
    <Badge variant={VARIANT[priority]} hoverBorder={hoverBorder}>
      {priority}
    </Badge>
  );
}
