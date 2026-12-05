import { Badge } from "@astryxdesign/core/Badge";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { CHECKLIST_TEXT } from "@/components/onboarding/text";
import { REQUEST_STATUS_LABELS } from "@/components/leave/text";
import { STATUS_LABELS } from "@/components/people/text";
import { VOCAB } from "@/components/ui/text";
import type { EmployeeStatus, LeaveRequestStatus } from "@/lib/types";

export type TaskStatus = "todo" | "overdue" | "done";

// Colour only for status (006 look): pending amber, approved and active green, rejected and overdue red, the rest grey.
type Variant = "neutral" | "success" | "warning" | "error";

const EMPLOYEE: Record<EmployeeStatus, Variant> = { onboarding: "neutral", active: "success", exited: "neutral" };
const REQUEST: Record<LeaveRequestStatus, Variant> = {
  pending: "warning",
  approved: "success",
  rejected: "error",
  cancelled: "neutral",
};
const TASK: Record<TaskStatus, Variant> = { todo: "neutral", overdue: "error", done: "success" };
const TASK_LABELS: Record<TaskStatus, string> = {
  todo: CHECKLIST_TEXT.toDo,
  overdue: CHECKLIST_TEXT.overdueBadge,
  done: CHECKLIST_TEXT.doneBadge,
};

type Props =
  | { kind: "employee"; status: EmployeeStatus }
  | { kind: "request"; status: LeaveRequestStatus; /** In a tight row: the short word ("Waiting") below 768 px, the full words from there up. A screen reader always hears the full words. */ compact?: boolean }
  | { kind: "task"; status: TaskStatus };

/** The word on a request badge. A pending request uses the shared waiting words. */
export function requestStatusLabel(status: LeaveRequestStatus, compact = false): string {
  if (status === "pending") return compact ? VOCAB.waiting.short : VOCAB.waiting.full;
  return REQUEST_STATUS_LABELS[status];
}

/** The one badge for every status. It always shows the status word, never colour alone. */
export function StatusBadge(props: Props) {
  if (props.kind === "employee") return <Badge variant={EMPLOYEE[props.status]} label={STATUS_LABELS[props.status]} />;
  if (props.kind === "request") {
    const variant = REQUEST[props.status];
    const full = requestStatusLabel(props.status);
    const short = requestStatusLabel(props.status, true);
    if (!props.compact || short === full) return <Badge variant={variant} label={full} />;
    return (
      <span className="inline-flex">
        <span className="inline-flex md:hidden" aria-hidden="true">
          <Badge variant={variant} label={short} />
        </span>
        <span className="md:hidden">
          <VisuallyHidden>{full}</VisuallyHidden>
        </span>
        <span className="hidden md:inline-flex">
          <Badge variant={variant} label={full} />
        </span>
      </span>
    );
  }
  return <Badge variant={TASK[props.status]} label={TASK_LABELS[props.status]} />;
}
