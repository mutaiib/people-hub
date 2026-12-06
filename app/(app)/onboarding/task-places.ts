import "server-only";
import { saveContactInPlaceAction } from "@/app/(app)/people/actions";
import type { TaskPlaces } from "@/components/onboarding/task-opener";
import { readPolicy } from "@/app/(app)/assistant/policy";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getContact } from "@/lib/data/people";
import { templateTaskKey } from "@/lib/domain/onboarding";
import type { OnboardingOwner } from "@/lib/types";

// What the new hire's own tasks need to open in place (006 Story 12 check 40): the leave policy for
// its dialog, and their contact details for the contact dialog. Each read asks the guard as before:
// the policy with assistant.read_policy (every role), the contact with employee.edit_own_contact
// (only the person themselves). Read only when such a task is open, so other pages read nothing new.
// The contact dialog posts saveContactInPlaceAction: same guard and save as My profile, no redirect.

type OpenTask = { owner: OnboardingOwner; sortOrder: number; doneBy?: string | null };

/** `tasks` are the signed-in person's own tasks; `userId` is theirs. */
export async function readTaskPlaces(tasks: readonly OpenTask[], userId: string): Promise<TaskPlaces> {
  const open = new Set(tasks.filter((task) => !task.doneBy).map(templateTaskKey));
  const [policy, contact] = await Promise.all([
    open.has("leave_policy") ? readPolicy() : null,
    open.has("contact_details") ? readContact(userId) : null,
  ]);
  return { policy, contact };
}

async function readContact(userId: string): Promise<TaskPlaces["contact"]> {
  const target = await employeeTarget(userId);
  if (!target) return null;
  const gate = await authorize("employee.edit_own_contact", target);
  const contact = gate.ok ? await getContact(gate.grant) : null;
  if (!contact) return null;
  return {
    // Saved from the task, the dialog stays on the page it opened on (check 40, T204).
    action: saveContactInPlaceAction.bind(null, target.employeeId),
    initial: { phone: contact.phone ?? "", emergencyContact: contact.emergencyContact ?? "" },
  };
}
