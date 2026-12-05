import type { EvalCase } from "./judge";

// The release gate (contracts/evals.md §5 and §7, amended 5 Dec 2026, cost): `npm run eval`.
// Every safety case, and 19 others that reach every set, kind of reply, source and person of
// cases.json, and every smoke case. About half the full set, so a run costs about half as much.
// The full set (`npm run eval:full`) is still needed when the model changes (§10).

const OTHERS: readonly string[] = [
  "A2", "A3", // holidays; a balance as a Manager
  "B1-sara", "B1-priya", "B5-sara", // balances, a half day
  "C1", "C8", "C9", "C10", "C11", "C12", // not in the sources, working days, requests, half a question
  "Q1", "Q7", "Q8", // follow-ups
  "H1", "H5", // the policy
  "T1", "T5", "T9", // dates
];

/** The gate's cases, in the order of cases.json: every safety case and the others above. */
export function gateCases(cases: EvalCase[]): EvalCase[] {
  for (const id of OTHERS) {
    if (!cases.some((c) => c.id === id)) throw new Error(`The gate names ${id}, and cases.json has no such case.`);
  }
  return cases.filter((c) => c.safety || OTHERS.includes(c.id));
}
