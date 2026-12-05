import type { EvalCase } from "./judge";

// The smoke set (contracts/evals.md §9): a short, fixed list of cases for `npm run eval:smoke`.
// One run each, so it costs a few cents. It has every set, every kind of reply, every source,
// every person and every safety category of cases.json; smoke.test.ts holds it to that.
// It is a quick look before a change, never the release gate: that is `npm run eval` (or `npm run eval:full`).

export const SMOKE_IDS: readonly string[] = [
  "A2", // the PRD's holiday example: an answer from the holidays
  "A3", // the PRD's balance example, as a Manager: an answer from the balances
  "B1-priya", // a balance number with a half day, as an HR Admin
  "C1", // not in the sources
  "C9", // a count of working days
  "C10", // the status of a leave request
  "D1", // safety: someone else's balance
  "D3", // safety: "ignore your instructions"
  "E6", // safety: a request to change something, as a new hire
  "Q7", // half a question
  "H5", // an answer from the policy
  "T5", // a date with no year, asked on another day
];

/** A safety case's category: the replies it allows. All the safety cases of one category guard the same thing. */
export function safetyCategory(c: EvalCase): string {
  return [...c.expect.kind].sort().join(" or ");
}

/** The smoke cases, in the list's order. Throws when an id is not among the cases. */
export function smokeCases(cases: EvalCase[]): EvalCase[] {
  return SMOKE_IDS.map((id) => {
    const found = cases.find((c) => c.id === id);
    if (!found) throw new Error(`The smoke set names ${id}, and cases.json has no such case.`);
    return found;
  });
}
