// The days available per leave type, this year and next, for the leave form. A plain module, not
// part of the client form, so the server pages (apply, record leave) can call it while rendering.

/** Days available per leave type, this year and next: the form shows the year the dates fall in. */
export type AvailableByYear = { thisYear: Record<string, number | null>; nextYear: Record<string, number | null> };

/** The days available per leave type, this year and next, from the two years' cards. */
export function availableByYear(
  cards: { leaveTypeId: string; available: number | null }[],
  nextCards: { leaveTypeId: string; available: number | null }[],
): AvailableByYear {
  const byType = (list: typeof cards) => Object.fromEntries(list.map((card) => [card.leaveTypeId, card.available]));
  return { thisYear: byType(cards), nextYear: byType(nextCards) };
}
