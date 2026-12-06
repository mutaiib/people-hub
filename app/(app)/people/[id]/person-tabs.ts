import { PROFILE_TEXT } from "@/components/people/text";
import { withFrom, type MenuKey } from "@/components/ui/crumbs";
import type { PageTab } from "@/components/ui/page-tabs";
import { authorize, type employeeTarget } from "@/lib/auth/guard";

type EmployeeTarget = NonNullable<Awaited<ReturnType<typeof employeeTarget>>>;

/**
 * A person's tabs under the one header (006 Story 12 check 41): Profile, Leave where leave.view
 * allows it (someone else's: your own leave is My leave), and History where activity_log.view
 * allows it, the log's own check (HR). A tab only shows: each page asks the guard again. Null when
 * Profile would be the only tab.
 */
export async function personTabs(target: EmployeeTarget, from: MenuKey | undefined): Promise<PageTab[] | null> {
  const [leaveGate, historyGate] = await Promise.all([authorize("leave.view", target), authorize("activity_log.view", { kind: "none" })]);
  const base = `/people/${target.employeeId}`;
  const { tabs } = PROFILE_TEXT;
  const items: PageTab[] = [{ value: "profile", label: tabs.profile, href: withFrom(base, from) }];
  if (leaveGate.ok && leaveGate.user.id !== target.employeeId) items.push({ value: "leave", label: tabs.leave, href: withFrom(`${base}/leave`, from) });
  if (historyGate.ok) items.push({ value: "history", label: tabs.history, href: withFrom(`${base}/history`, from) });
  return items.length > 1 ? items : null;
}
