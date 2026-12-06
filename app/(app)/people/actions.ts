"use server";

// The people form actions (contracts/routes.md "Actions" and "Forms: how errors show";
// research.md section 7; FR-012 to FR-014, FR-019 to FR-022, FR-027 to FR-029, FR-039).
// A server action is an address anyone can post to, whatever page shows the form. So each action
// asks the guard again, and the page's own check is not trusted. Who is acting comes only from the
// grant, never from the form or the previous state: neither is read for that.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { withNonce } from "@/components/ui/one-time";
import {
  addEmployee,
  editEmployee,
  editOwnContact,
  exitEmployee,
  moveBack,
  moveReports,
  type ChangeResult,
} from "@/lib/data/people-changes";
import { todayInZone } from "@/lib/domain/dates";
import type { FieldName, MessageKey, RawInput } from "@/lib/domain/employee-input";

/** What a people form shows after a post: the typed values, and the messages if it was refused. */
export type FormState = {
  /** What the person typed, to refill every field (FR-039). */
  values: Partial<Record<FieldName, string>>;
  fieldErrors: Partial<Record<FieldName, MessageKey>>;
  formError?: MessageKey;
  /** What each message needs, keyed by message key, as the refusal gave it (B6). */
  names?: Extract<ChangeResult, { ok: false }>["names"];
  /** A contact save that stayed on its page: the notice to show (006 Story 12 check 40). */
  saved?: ContactNotice;
};

/** The notices a contact save that stays on its page shows (components/people/text.ts, noticeText). */
export type ContactNotice = "contact_saved" | "contact_task_done" | "contact_unchanged";

/** The fields on the add form (contracts/routes.md "Add employee"). Phone and emergency contact are not on it. */
const ADD_FIELDS = [
  "fullName",
  "workEmail",
  "jobTitle",
  "departmentId",
  "managerId",
  "role",
  "joinDate",
  // Only sent when the join date is more than 30 days ago (006 Story 10 check 8).
  "startAs",
] as const satisfies readonly FieldName[];

/**
 * The named fields as plain text, as typed (not trimmed: the rules trim). Anyone can post here, so
 * a field counts only when it came exactly once and as text. A missing, repeated or file field is
 * left out, and the rules then say it is required. Every other entry in the post is ignored.
 */
function readFields(formData: unknown, fields: readonly FieldName[]): Partial<Record<FieldName, string>> {
  const values: Partial<Record<FieldName, string>> = {};
  // A crafted post can send something other than a form as the second argument.
  if (!(formData instanceof FormData)) return values;
  for (const field of fields) {
    const entries = formData.getAll(field);
    if (entries.length === 1 && typeof entries[0] === "string") {
      values[field] = entries[0];
    }
  }
  return values;
}

/** The form's answer to a refusal: the messages, and every field as the person typed it. */
function refused(values: FormState["values"], result: Extract<ChangeResult, { ok: false }>): FormState {
  return {
    values,
    fieldErrors: result.fieldErrors,
    ...(result.formError !== undefined && { formError: result.formError }),
    ...(result.names !== undefined && { names: result.names }),
  };
}

/**
 * The fields on the edit form (contracts/routes.md "Edit employee"): the add form's seven, then
 * phone and emergency contact. Status is not on the form.
 */
const EDIT_FIELDS = [
  ...ADD_FIELDS.filter((field) => field !== "startAs"),
  "phone",
  "emergencyContact",
] as const satisfies readonly FieldName[];

/**
 * HR adds an employee. On success, goes to the new hire's checklist with the "added" notice (006
 * Story 1 check 1), or to the profile of someone added as already working here, who has no
 * checklist (006 Story 10 check 8).
 */
export async function addEmployeeAction(_previous: FormState, formData: FormData): Promise<FormState> {
  // Not signed in: the guard sends the visitor to /sign-in.
  const gate = await authorize("employee.create", { kind: "none" });
  const values = readFields(formData, ADD_FIELDS);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const input: RawInput = values;
  const result = await addEmployee(gate.grant, input);
  if (!result.ok) return refused(values, result);

  // withNonce makes each save's address new, so a second save still closes the dialog.
  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/people", "layout");
  redirect(
    result.addedAs === "working"
      ? `/people/${result.employeeId}?notice=added`
      : `/onboarding/${result.employeeId}?notice=added`,
  );
}

/**
 * HR edits one employee. On success, goes to their profile with the "saved" notice, or with no
 * notice when nothing changed. The edit page binds `employeeId`, but anyone can post here with any
 * value in its place, so it is used only to ask employeeTarget() who the person is.
 */
export async function editEmployeeAction(
  employeeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  // Not signed in: the guard sends the visitor to /sign-in. A posted id that is not text matches
  // nobody, so it gets the same answer as an unknown id.
  const target = await employeeTarget(typeof employeeId === "string" ? employeeId : "");
  const values = readFields(formData, EDIT_FIELDS);
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("employee.edit", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  // No id goes in: editEmployee acts on the person in the grant.
  const input: RawInput = values;
  const result = await editEmployee(gate.grant, input);
  if (!result.ok) return refused(values, result);

  // The address uses the id as stored, from the guard, not the text that was posted.
  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/people", "layout");
  const profile = `/people/${target.employeeId}`;
  redirect(result.changed ? `${profile}?notice=saved` : profile);
}

/** The fields on the exit form (006 Story 11 check 36): why, the optional note, the last working day. */
const EXIT_FIELDS = ["exitReason", "exitNote", "lastDay"] as const satisfies readonly FieldName[];

/**
 * HR exits one employee (contracts/routes.md "Confirm exit" and "Actions"; 006 Story 11 check 36).
 * On success, goes to their profile with the "exited" notice; if HR exited herself, the guard then
 * sends her to /sign-in. The exit page binds `employeeId`, but anyone can post here with any value
 * in its place, so it is used only to ask employeeTarget() who the person is. Only the three exit
 * fields are read from the post; the rules check them against the company's today.
 */
export async function exitEmployeeAction(
  employeeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  // Not signed in: the guard sends the visitor to /sign-in. A posted id that is not text matches
  // nobody, so it gets the same answer as an unknown id.
  const target = await employeeTarget(typeof employeeId === "string" ? employeeId : "");
  const values = readFields(formData, EXIT_FIELDS);
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("employee.exit", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  // Today is the company's, never a value from the post: the last working day can't be after it.
  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  // No id goes in: exitEmployee acts on the person in the grant.
  const result = await exitEmployee(gate.grant, today, values);
  if (!result.ok) return refused(values, result);

  // The address uses the id as stored, from the guard, not the text that was posted.
  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/people", "layout");
  redirect(`/people/${target.employeeId}?notice=exited`);
}

/**
 * HR moves all of one person's direct reports to one new manager, from the exit page (006 Story 10
 * check 7; ER-4 red line of 5 Dec 2026). On success, goes back to the exit page with the "moved"
 * notice, where the exit can now go ahead. The page binds `employeeId`, but anyone can post here
 * with any value in its place, so it is used only to ask employeeTarget() who the person is. Only
 * the manager field is read from the post.
 */
export async function moveReportsAction(
  employeeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  // Not signed in: the guard sends the visitor to /sign-in. A posted id that is not text matches
  // nobody, so it gets the same answer as an unknown id.
  const target = await employeeTarget(typeof employeeId === "string" ? employeeId : "");
  const values = readFields(formData, ["managerId"]);
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("employee.move_reports", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  // No id goes in: moveReports acts on the person in the grant.
  const result = await moveReports(gate.grant, { managerId: values.managerId });
  if (!result.ok) return refused(values, result);

  // The address uses the id as stored, from the guard, not the text that was posted. It names who
  // moved and to whom, for the notice's Undo, which asks the guard again for each (006 Story 12
  // check 23). The move ran from a dialog: the nonce makes each landing new, so it closes.
  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/people", "layout");
  const moved = new URLSearchParams({ notice: "moved", moved_to: (values.managerId ?? "").trim(), moved: (result.moved ?? []).join(",") });
  redirect(withNonce(`/people/${target.employeeId}/exit?${moved}`));
}

/** The most people one Undo after Move all puts back: more than any team, fewer than a crafted post could send. */
const UNDO_MOVE_MAX = 200;

/**
 * Undo after Move all, from the "moved" notice on the exit page (006 Story 12 check 23). The page
 * binds `employeeId`, the person leaving, used only to ask employeeTarget() who they are: everyone
 * goes back to them. The form posts each person moved in `person` and the manager they moved to in
 * `to`. Each person is asked of the guard on their own (employee.edit, as a single manager edit),
 * and moveBack runs the single-edit manager rule in its own transaction with its own activity_log
 * row. One that can't go back stays where it is and never stops the others; the notice says how
 * many went back and how many stayed.
 */
export async function undoMoveAction(employeeId: string, formData: FormData): Promise<void> {
  const leaving = await employeeTarget(typeof employeeId === "string" ? employeeId : "");
  const posted = formData instanceof FormData ? formData.getAll("person").filter((value): value is string => typeof value === "string") : [];
  const toEntries = formData instanceof FormData ? formData.getAll("to") : [];
  const to = toEntries.length === 1 && typeof toEntries[0] === "string" ? toEntries[0].trim() : "";
  if (!leaving || posted.length === 0 || posted.length > UNDO_MOVE_MAX || to === "") return redirect("/people");

  let undone = 0;
  let kept = 0;
  const seen = new Set<string>();
  for (const id of posted) {
    const target = await employeeTarget(id);
    if (!target) {
      kept++;
      continue;
    }
    if (seen.has(target.employeeId)) continue;
    seen.add(target.employeeId);

    const gate = await authorize("employee.edit", target);
    if (!gate.ok) {
      kept++;
      continue;
    }
    try {
      // No id goes in for the person: moveBack acts on the one in the grant, in its own transaction.
      const result = await moveBack(gate.grant, { managerId: leaving.employeeId, fromManagerId: to });
      if (result.ok) undone++;
      else kept++;
    } catch (error) {
      // That one rolled back on its own and stays; the rest go on.
      console.error("Undo move: one move back failed:", error instanceof Error ? error.message : error);
      kept++;
    }
  }

  if (undone > 0) revalidatePath("/people", "layout");
  redirect(withNonce(`/people/${leaving.employeeId}/exit?notice=move_undone&undone=${undone}&kept=${kept}`));
}

/** The fields on the contact form (contracts/routes.md "Edit my contact details"): these two only. */
const CONTACT_FIELDS = ["phone", "emergencyContact"] as const satisfies readonly FieldName[];

/**
 * The save both contact actions share: the guard, then editOwnContact. The page binds `employeeId`,
 * but anyone can post here with any value in its place, so it is used only to ask employeeTarget()
 * who the person is; the guard then allows this only on the signed-in person themselves. Only the
 * two contact fields are read from the post. A refusal comes back as the form's state.
 */
async function saveOwnContact(
  employeeId: unknown,
  formData: FormData,
): Promise<{ refused: FormState } | { values: FormState["values"]; result: Extract<ChangeResult, { ok: true }> }> {
  // Not signed in: the guard sends the visitor to /sign-in. A posted id that is not text matches
  // nobody, so it gets the same answer as an unknown id.
  const target = await employeeTarget(typeof employeeId === "string" ? employeeId : "");
  const values = readFields(formData, CONTACT_FIELDS);
  if (!target) return { refused: { values, fieldErrors: {}, formError: "not_found" } };
  const gate = await authorize("employee.edit_own_contact", target);
  if (!gate.ok) return { refused: { values, fieldErrors: {}, formError: "no_access" } };

  // No id goes in: editOwnContact acts on the person in the grant.
  const result = await editOwnContact(gate.grant, { phone: values.phone, emergencyContact: values.emergencyContact });
  if (!result.ok) return { refused: refused(values, result) };
  return { values, result };
}

/** The notice for a contact save, or "all_done" when it finished the new hire's last task (Story 10 check 15). */
function contactNotice(result: Extract<ChangeResult, { ok: true }>): ContactNotice | "contact_all_done" {
  if (!result.changed) return "contact_unchanged";
  if (result.contactTask === undefined) return "contact_saved";
  return result.contactTask === "all_done" ? "contact_all_done" : "contact_task_done";
}

/**
 * A person edits their own phone and emergency contact on My profile (contracts/routes.md "Edit my
 * contact details" and "Actions"). On success, goes back to My profile, which holds the form, with
 * the "contact saved" notice, or "unchanged" when nothing changed. When the save also did the new
 * hire's contact-details task, the notice says so (Story 10 check 15).
 */
export async function editOwnContactAction(
  employeeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const saved = await saveOwnContact(employeeId, formData);
  if ("refused" in saved) return saved.refused;

  // The old contact page is removed (006 Story 11 check 18, T134): the form is on My profile, so a
  // save always goes back there, and no `from` is read.
  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/", "layout");
  redirect(withNonce(`/my-profile?notice=${contactNotice(saved.result)}`));
}

/**
 * The same save from the new hire's contact task, in its dialog on Home or a checklist (006 Story 12
 * check 40, T204). It stays on that page: the pages refresh in place and the notice comes back as
 * the form's state, so the dialog closes and the task ticks where it is. The same guard and the same
 * save as editOwnContactAction. Nothing in the post picks where to go. The save that finishes the
 * last open task lands on the finished checklist, as marking the last task does
 * (completeTaskAction): the new hire is Active then, and My checklist no longer shows them a list.
 */
export async function saveContactInPlaceAction(
  employeeId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const saved = await saveOwnContact(employeeId, formData);
  if ("refused" in saved) return saved.refused;

  revalidatePath("/", "layout");
  const notice = contactNotice(saved.result);
  // The address uses the id as stored, from the save, not the text that was posted.
  // redirect() works by throwing, so it stays outside any try block.
  if (notice === "contact_all_done") redirect(`/onboarding/${saved.result.employeeId}?notice=all_done`);
  return { values: saved.values, fieldErrors: {}, saved: notice };
}
