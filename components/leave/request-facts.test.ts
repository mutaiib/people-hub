import { describe, expect, it } from "vitest";
import { requestFacts } from "./request-facts";

// Code review, 5 Dec 2026: the dialogs are browser code, so whatever goes into their props is sent
// to the browser. Only the facts a dialog shows go in, never the whole server row.
describe("requestFacts", () => {
  const facts = {
    requestId: "r1",
    fullName: "Sara Khan",
    typeName: "Annual",
    startDate: "2026-12-08",
    endDate: "2026-12-09",
    halfDay: false,
    workingDays: 2,
    reason: "Family",
  };

  it("keeps the facts a dialog shows and drops everything else", () => {
    const row = { ...facts, employeeId: "e1", managerId: "m1", email: "sara@example.com", balanceAfter: 4, approve: () => {} };
    expect(requestFacts(row)).toEqual(facts);
  });

  it("leaves out a reason the row doesn't have", () => {
    const { reason: _reason, ...withoutReason } = facts;
    void _reason;
    expect(requestFacts(withoutReason)).toEqual(withoutReason);
  });

  // Check 38: the Approve confirm warns "Not enough days" when the days would run short, so the
  // days left after the request go in when the row has them; nothing else from the balance does.
  it.each([[-1], [0], [null]])("keeps the days left after (%j) when the row has them", (leftAfter) => {
    const row = { ...facts, leftAfter, yearDays: 25, employeeId: "e1" };
    expect(requestFacts(row)).toEqual({ ...facts, leftAfter });
  });
});
