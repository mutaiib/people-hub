import { describe, expect, it } from "vitest";
import { checkSignIn } from "@/lib/domain/sign-in";
import type { EmployeeStatus } from "@/lib/types";

// checkSignIn(employeeId, demoUsers): research.md section 1, contracts/routes.md "Actions".
// It refuses a value that is not a UUID, an id that is not listed, and an Exited person.

const ACTIVE_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const ONBOARDING_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const EXITED_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";
const NOT_LISTED_ID = "e4f6b8d0-3e5a-4c7d-a9f1-4a6b8c0d2e44";
// On the list, so only the UUID check can refuse it.
const LISTED_NON_UUID = "priya-nair";

const demoUsers: { id: string; status: EmployeeStatus }[] = [
  { id: ACTIVE_ID, status: "active" },
  { id: ONBOARDING_ID, status: "onboarding" },
  { id: EXITED_ID, status: "exited" },
  { id: LISTED_NON_UUID, status: "active" },
];

describe("checkSignIn", () => {
  it.each([
    ["active", ACTIVE_ID],
    ["onboarding", ONBOARDING_ID],
  ])("lets in a listed person who is %s", (_status, id) => {
    expect(checkSignIn(id, demoUsers)).toEqual({ ok: true });
  });

  it("refuses a valid UUID that is not on the list", () => {
    expect(checkSignIn(NOT_LISTED_ID, demoUsers)).toEqual({ ok: false });
  });

  it.each([
    ["a non-UUID string", LISTED_NON_UUID],
    ["an empty string", ""],
    ["undefined", undefined],
  ])("refuses %s", (_label, id) => {
    expect(checkSignIn(id, demoUsers)).toEqual({ ok: false });
  });

  it("refuses a listed person whose status is exited", () => {
    expect(checkSignIn(EXITED_ID, demoUsers)).toEqual({ ok: false });
  });
});
