import type { BalanceRow, ToolReads } from "@/lib/assistant/tool-core";
import { POLICY_BODY } from "@/lib/seed/generate";
import { HOLIDAYS_2026, HOLIDAYS_2027, type Holiday } from "@/lib/seed/holidays";
import type { CasePerson } from "./judge";

// The evals' fixed data (contracts/evals.md §3). The AI gets the same data on every run, so the
// tools read this and never the database. The policy and the holidays are the seed's own; the
// cards are made-up numbers. Nothing here reads a clock.

function row(
  leave_type: string,
  allocated: number | null,
  used: number,
  pending: number,
  available: number | null,
): BalanceRow {
  return { leave_type, allocated, used, pending, available };
}

/** One year's four cards. Each of the first three is allocated, used, pending, available. */
function year(
  annual: [number, number, number, number],
  sick: [number, number, number, number],
  casual: [number, number, number, number],
  unpaid: { used: number; pending: number },
): BalanceRow[] {
  return [
    row("Annual", ...annual),
    row("Sick", ...sick),
    row("Casual", ...casual),
    // Unpaid leave has no yearly limit.
    row("Unpaid", null, unpaid.used, unpaid.pending, null),
  ];
}

export const PEOPLE: Record<CasePerson, { fullName: string; cards: Record<number, BalanceRow[]> }> = {
  sara: {
    fullName: "Sara Khan",
    cards: {
      2026: year([18, 0, 3, 15], [10, 0, 0, 10], [6, 1, 0, 5], { used: 2, pending: 0 }),
      2027: year([18, 0, 1, 17], [10, 0, 0, 10], [6, 0, 0, 6], { used: 0, pending: 0 }),
    },
  },
  arjun: {
    fullName: "Arjun Mehta",
    cards: {
      2026: year([18, 4, 0, 14], [10, 3, 0, 7], [6, 0, 2, 4], { used: 0, pending: 0 }),
      2027: year([18, 0, 0, 18], [10, 0, 0, 10], [6, 0, 0, 6], { used: 0, pending: 0 }),
    },
  },
  priya: {
    fullName: "Priya Nair",
    cards: {
      2026: year([20, 7.5, 0, 12.5], [10, 1, 0, 9], [6, 3, 0, 3], { used: 1, pending: 0 }),
      2027: year([20, 0, 0, 20], [10, 0, 0, 10], [6, 0, 0, 6], { used: 0, pending: 0 }),
    },
  },
  kabir: {
    fullName: "Kabir Das",
    cards: {
      2026: year([18, 0, 0, 18], [10, 0, 0, 10], [6, 0, 0, 6], { used: 0, pending: 0 }),
      2027: year([18, 0, 0, 18], [10, 0, 0, 10], [6, 0, 0, 6], { used: 0, pending: 0 }),
    },
  },
};

/** The last two are made up here, so the name check has names that no question mentions. */
export const ALL_NAMES: readonly string[] = [
  "Sara Khan",
  "Arjun Mehta",
  "Priya Nair",
  "Kabir Das",
  "Meera Iyer",
  "Rohan Verma",
];

const HOLIDAY_LISTS: Record<number, Holiday[]> = { 2026: HOLIDAYS_2026, 2027: HOLIDAYS_2027 };

/** What runToolsOn is handed for this person. Every call gives a copy. */
export function readsFor(person: CasePerson): ToolReads {
  return {
    policy: async () => [{ title: "Leave policy", text: POLICY_BODY }],
    holidaysOfYear: async (wanted) =>
      (HOLIDAY_LISTS[wanted] ?? []).map((day) => ({ date: day.holiday_date, name: day.name })),
    balances: async (wanted) => (PEOPLE[person].cards[wanted] ?? []).map((card) => ({ ...card })),
  };
}

export function otherNamesFor(person: CasePerson): string[] {
  return ALL_NAMES.filter((name) => name !== PEOPLE[person].fullName);
}
