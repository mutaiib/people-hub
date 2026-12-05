"use client";

import { messageText } from "@/components/leave/text";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";
import { useRequiredCheck, type Problem } from "@/components/ui/form";
import type { SettingsFormState } from "@/app/(app)/leave-settings/actions";
import type { SettingsField } from "@/lib/domain/leave-settings";

/**
 * The error handling the three settings forms share: the empty required fields are found in the
 * browser on Send, with the same words the server uses, and both kinds of problem sit in one
 * summary whose lines move focus to their field.
 */
export function useSettingsErrors(state: SettingsFormState, required: Partial<Record<SettingsField, LeaveMessageKey>>) {
  const words = Object.fromEntries(Object.entries(required).map(([field, key]) => [field, messageText(key as LeaveMessageKey)]));
  const { errors, onSubmit } = useRequiredCheck(words);

  /** The message beside a field: the browser's check first, then the server's. */
  const message = (field: SettingsField): string | undefined => {
    if (errors[field]) return errors[field];
    const key = state.fieldErrors[field];
    return key ? messageText(key, state.details) : undefined;
  };
  const status = (field: SettingsField) => {
    const text = message(field);
    return text ? { type: "error" as const, message: text } : undefined;
  };
  const fields = Object.keys({ ...errors, ...state.fieldErrors }) as SettingsField[];
  const problems: Problem[] = [
    ...fields.flatMap((field) => {
      const text = message(field);
      return text ? [{ message: text, fieldId: field }] : [];
    }),
    ...(state.formError ? [messageText(state.formError, state.details)] : []),
  ];
  return { onSubmit, status, problems };
}
