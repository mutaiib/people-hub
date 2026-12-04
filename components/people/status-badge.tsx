import { Badge } from "@astryxdesign/core/Badge";
import { STATUS_LABELS } from "@/components/people/text";
import type { EmployeeStatus } from "@/lib/types";

const VARIANTS = { onboarding: "info", active: "success", exited: "neutral" } as const;

export function StatusBadge({ status }: { status: EmployeeStatus }) {
  return <Badge variant={VARIANTS[status]} label={STATUS_LABELS[status]} />;
}
