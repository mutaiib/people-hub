import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Grant } from "@/lib/auth/guard";

// Home's reads (app/(app)/_home/reads.ts). Home makes one read per card, shared by the figure tiles
// and the parts below it (owner, 14:20). For approvals (006 Story 11 check 6; task T095): the "all"
// list is read once; the "Waiting for you" card narrows it to the default list, and the counts
// ("For you", "with managers") come from the same rows. No new query and no change to can().

const mocks = vi.hoisted(() => ({
  listPendingForApprover: vi.fn(),
  listNewHires: vi.fn(),
  getMyChecklistProgress: vi.fn(),
}));

vi.mock("@/lib/data/leave", () => ({ listPendingForApprover: mocks.listPendingForApprover }));
vi.mock("@/lib/data/home", () => ({ getHeadcount: vi.fn(), listOffThisWeek: vi.fn() }));
vi.mock("@/lib/data/onboarding", () => ({
  listNewHires: mocks.listNewHires,
  getMyChecklistProgress: mocks.getMyChecklistProgress,
}));

// React's cache() keeps one answer per argument list for one server request. Here: a memo for the
// whole test file run, cleared before each test, so "read once" can be seen.
const memo = vi.hoisted(() => new Map<unknown, Map<string, unknown>>());
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <A extends unknown[], R>(fn: (...args: A) => R) => {
    const answers = new Map<string, unknown>();
    memo.set(fn, answers);
    const ids = new Map<unknown, number>();
    // Objects by identity, as React does; other values as they are.
    const keyOf = (args: A) =>
      args.map((arg) => (typeof arg === "object" && arg !== null ? `#${ids.get(arg) ?? ids.set(arg, ids.size).get(arg)}` : String(arg))).join("|");
    return (...args: A): R => {
      const key = keyOf(args);
      if (!answers.has(key)) answers.set(key, fn(...args));
      return answers.get(key) as R;
    };
  },
}));

const { loadMyChecklistProgress, loadPending, loadPendingCounts } = await import("@/app/(app)/_home/reads");

const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";

const grant = { user: { id: PRIYA_ID } } as unknown as Grant;

/** HR's "all" list: two from Arjun's team, one from someone with no manager, one from her own report. */
const ALL = [
  { requestId: "r1", fullName: "Sara Khan", managerId: ARJUN_ID },
  { requestId: "r2", fullName: "Lena Fox", managerId: null },
  { requestId: "r3", fullName: "Isha Pillai", managerId: ARJUN_ID },
  { requestId: "r4", fullName: "Arjun Mehta", managerId: PRIYA_ID },
];

beforeEach(() => {
  vi.clearAllMocks();
  for (const answers of memo.values()) answers.clear();
  mocks.listPendingForApprover.mockResolvedValue(ALL);
});

describe("Home's approvals read", () => {
  it("reads the full list once, for both the card and the counts", async () => {
    await loadPending(grant);
    await loadPendingCounts(grant);
    await loadPending(grant);

    expect(mocks.listPendingForApprover).toHaveBeenCalledTimes(1);
    expect(mocks.listPendingForApprover).toHaveBeenCalledWith(grant, "all");
  });

  it("the card keeps HR's default list: no-manager requests and her own report's, in order", async () => {
    const rows = await loadPending(grant);

    expect(rows.map((row: { fullName: string }) => row.fullName)).toEqual(["Lena Fox", "Arjun Mehta"]);
  });

  it("the counts: 2 for her, 4 in all, so 2 wait with managers", async () => {
    await expect(loadPendingCounts(grant)).resolves.toEqual({ mine: 2, all: 4 });
  });

  it("a manager's list and counts are the same as before", async () => {
    const arjun = { user: { id: ARJUN_ID } } as unknown as Grant;
    mocks.listPendingForApprover.mockResolvedValue([ALL[0], ALL[2]]);

    const rows = await loadPending(arjun);

    expect(rows).toEqual([ALL[0], ALL[2]]);
    await expect(loadPendingCounts(arjun)).resolves.toEqual({ mine: 2, all: 2 });
  });
});

// A new hire's progress on Home (006 Story 11 check 10; task T098 b): one read, with the grant given.
describe("Home's new-hire progress read", () => {
  it("passes the grant and today to getMyChecklistProgress, once", async () => {
    mocks.getMyChecklistProgress.mockResolvedValue({ done: 5, total: 8, nextTitle: "Read the leave policy" });

    await expect(loadMyChecklistProgress(grant, "2026-12-07")).resolves.toEqual({ done: 5, total: 8, nextTitle: "Read the leave policy" });
    await loadMyChecklistProgress(grant, "2026-12-07");

    expect(mocks.getMyChecklistProgress).toHaveBeenCalledTimes(1);
    expect(mocks.getMyChecklistProgress).toHaveBeenCalledWith(grant, "2026-12-07");
  });
});
