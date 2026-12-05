import { describe, expect, it } from "vitest";
import { arrangeSignInList, checkSignIn, signedOutName, type SignInCandidate } from "@/lib/domain/sign-in";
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

// arrangeSignInList(rows): the sign-in list (006 Story 8 check 7; PRD §5 sign-in, line added
// 5 Dec 2026; task T053). The seeded people in their set order, then the people added in the app
// (they have an employee.create row in the activity log), newest first. Exited people never
// appear, and a seeded person who was never on the list stays off it.
describe("arrangeSignInList", () => {
  type Row = SignInCandidate & { label: string };

  function person(label: string, fields: Partial<SignInCandidate>): Row {
    return {
      id: `id-${label}`,
      fullName: label,
      status: "active",
      demoLoginOrder: null,
      addedAt: null,
      createdAt: "2026-11-01T08:00:00.000000Z",
      label,
      ...fields,
    };
  }

  const priya = person("Priya", { demoLoginOrder: 1 });
  const arjun = person("Arjun", { demoLoginOrder: 2 });
  const sara = person("Sara", { demoLoginOrder: 3 });
  const kabir = person("Kabir", { demoLoginOrder: 4, status: "onboarding" });
  /** Seeded, never on the sign-in list. */
  const seededOnly = person("Seeded only", {});
  const firstHire = person("First hire", { status: "onboarding", addedAt: "2026-12-05T09:00:00.000000Z" });
  const secondHire = person("Second hire", { status: "onboarding", addedAt: "2026-12-05T10:30:00.000000Z" });
  const activeHire = person("Active hire", { status: "active", addedAt: "2026-12-01T08:00:00.000000Z" });
  const exitedHire = person("Exited hire", { status: "exited", addedAt: "2026-12-04T08:00:00.000000Z" });

  const labels = (rows: { label: string }[]) => rows.map((row) => row.label);

  it("lists the seeded people in their set order, whatever order they come in", () => {
    expect(labels(arrangeSignInList([sara, kabir, priya, arjun]))).toEqual(["Priya", "Arjun", "Sara", "Kabir"]);
  });

  it("puts the people added in the app after the seeded people, newest first", () => {
    const rows = [firstHire, sara, activeHire, priya, secondHire, arjun];
    expect(labels(arrangeSignInList(rows))).toEqual([
      "Priya",
      "Arjun",
      "Sara",
      "Second hire",
      "First hire",
      "Active hire",
    ]);
  });

  it("marks who was added in the app", () => {
    const rows = arrangeSignInList([firstHire, priya]);
    expect(rows.map((row) => [row.label, row.addedInApp])).toEqual([
      ["Priya", false],
      ["First hire", true],
    ]);
  });

  it("leaves out a seeded person who was never on the list", () => {
    expect(labels(arrangeSignInList([priya, seededOnly, firstHire]))).toEqual(["Priya", "First hire"]);
  });

  it("leaves out Exited people, seeded or added", () => {
    const exitedSeeded = person("Exited seeded", { demoLoginOrder: 9, status: "exited" });
    expect(labels(arrangeSignInList([priya, exitedSeeded, exitedHire, firstHire]))).toEqual(["Priya", "First hire"]);
  });

  it("lists a seeded person once, in the seeded part, even with an add row", () => {
    const both = person("Both", { demoLoginOrder: 5, addedAt: "2026-12-05T11:00:00.000000Z" });
    const rows = arrangeSignInList([both, firstHire, priya]);
    expect(rows.map((row) => [row.label, row.addedInApp])).toEqual([
      ["Priya", false],
      ["Both", false],
      ["First hire", true],
    ]);
  });

  // 006 Story 12 check 19: the seed's history writes employee.create rows too, dated before the
  // seed loaded the person. Only an add made in the app (its row written with the person, in one
  // transaction, so at the same moment or later) counts as added in the app.
  it("leaves out a seeded new hire whose add row is older than their record (seed history)", () => {
    const seededHire = person("Seeded hire", { status: "onboarding", addedAt: "2026-11-20T09:00:00.000000Z", createdAt: "2026-12-05T06:00:00.000000Z" });
    const sameMoment = person("Added now", { addedAt: "2026-12-05T10:00:00.000000Z", createdAt: "2026-12-05T10:00:00.000000Z" });
    expect(labels(arrangeSignInList([priya, seededHire, sameMoment]))).toEqual(["Priya", "Added now"]);
  });

  it("with only seed history, the list is the seeded people alone (no Added by HR part)", () => {
    const seededHire = person("Seeded hire", { addedAt: "2026-11-20T09:00:00.000000Z", createdAt: "2026-12-05T06:00:00.000000Z" });
    const rows = arrangeSignInList([priya, arjun, seededHire]);
    expect(rows.some((row) => row.addedInApp)).toBe(false);
    expect(labels(rows)).toEqual(["Priya", "Arjun"]);
  });

  it("orders two people added at the same moment by name", () => {
    const same = "2026-12-05T12:00:00.000000Z";
    const zoe = person("Zoe", { addedAt: same });
    const ana = person("Ana", { addedAt: same });
    expect(labels(arrangeSignInList([zoe, ana]))).toEqual(["Ana", "Zoe"]);
  });

  it("does not change the list it is given", () => {
    const rows = [sara, priya];
    arrangeSignInList(rows);
    expect(labels(rows)).toEqual(["Sara", "Priya"]);
  });
});

// The notice after Switch user (006 Story 11 check 5; task T098 a): "Signed out of Priya Nair." The id
// comes from the address, so the page names someone only when that exact id is on its own sign-in
// list, which anyone may already see. Anything else names nobody.
describe("signedOutName", () => {
  const LIST = [
    { id: "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11", fullName: "Priya Nair" },
    { id: "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22", fullName: "Arjun Mehta" },
  ];

  it("names a person on the list", () => {
    expect(signedOutName("6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11", LIST)).toBe("Priya Nair");
  });

  it.each([
    ["an id not on the list", "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c66"],
    ["the id in another letter case", "6F1C2A4E-3B7D-4C9A-8E21-5D0F9B3A7C11"],
    ["a name instead of an id", "Priya Nair"],
    ["nothing", undefined],
    ["an empty value", ""],
    ["a repeated value", ["6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11"]],
  ])("names nobody for %s", (_case, who) => {
    expect(signedOutName(who, LIST)).toBeNull();
  });
});
