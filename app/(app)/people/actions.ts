"use server";

// The people form actions (contracts/routes.md "Actions" and "Forms: how errors show";
// research.md section 7; FR-012 to FR-014, FR-029, FR-039).
// A server action is an address anyone can post to, whatever page shows the form. So each action
// asks the guard again, and the page's own check is not trusted. Who is acting comes only from the
// grant, never from the form or the previous state: neither is read for that.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authorize } from "@/lib/auth/guard";
import { addEmployee, type ChangeResult } from "@/lib/data/people-changes";
import type { FieldName, MessageKey, RawInput } from "@/lib/domain/employee-input";

/** What a people form shows after a post: the typed values, and the messages if it was refused. */
export type FormState = {
  /** What the person typed, to refill every field (FR-039). */
  values: Partial<Record<FieldName, string>>;
  fieldErrors: Partial<Record<FieldName, MessageKey>>;
  formError?: MessageKey;
  names?: { first?: string; last?: string; count?: number };
};

/** The fields on the add form (contracts/routes.md "Add employee"). Phone and emergency contact are not on it. */
const ADD_FIELDS = [
  "fullName",
  "workEmail",
  "jobTitle",
  "departmentId",
  "managerId",
  "role",
  "joinDate",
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

/** HR adds an employee. On success, goes to the new person's profile with the "added" notice. */
export async function addEmployeeAction(_previous: FormState, formData: FormData): Promise<FormState> {
  // Not signed in: the guard sends the visitor to /sign-in.
  const gate = await authorize("employee.create", { kind: "none" });
  const values = readFields(formData, ADD_FIELDS);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  const input: RawInput = values;
  const result = await addEmployee(gate.grant, input);
  if (!result.ok) return refused(values, result);

  // redirect() works by throwing, so it stays outside any try block.
  revalidatePath("/people", "layout");
  redirect(`/people/${result.employeeId}?notice=added`);
}
