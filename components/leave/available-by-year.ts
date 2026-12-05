// Server-side helper for the leave forms: kept out of the client file, so a server page can call it.
import type { ApplyFormProps } from "@/components/leave/apply-form";

/** The days available per leave type, this year and next, from the two years' cards. */
export function availableByYear(
  cards: { leaveTypeId: string; available: number | null }[],
  nextCards: { leaveTypeId: string; available: number | null }[],
): ApplyFormProps["available"] {
  const byType = (list: typeof cards) => Object.fromEntries(list.map((card) => [card.leaveTypeId, card.available]));
  return { thisYear: byType(cards), nextYear: byType(nextCards) };
}
