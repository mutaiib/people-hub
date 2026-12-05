import { Badge } from "@astryxdesign/core/Badge";
import { CHECKLIST_TEXT } from "@/components/onboarding/text";
import { REQUEST_STATUS_LABELS } from "@/components/leave/text";
import { STATUS_LABELS } from "@/components/people/text";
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
  | { kind: "request"; status: LeaveRequestStatus }
  | { kind: "task"; status: TaskStatus };

/** The one badge for every status. It always shows the status word, never colour alone. */
export function StatusBadge(props: Props) {
  if (props.kind === "employee") return <Badge variant={EMPLOYEE[props.status]} label={STATUS_LABELS[props.status]} />;
  if (props.kind === "request") return <Badge variant={REQUEST[props.status]} label={REQUEST_STATUS_LABELS[props.status]} />;
  return <Badge variant={TASK[props.status]} label={TASK_LABELS[props.status]} />;
}
