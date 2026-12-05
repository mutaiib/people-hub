import { nonced } from "@/tests/helpers/nonce";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addHolidayAction,
  editHolidayAction,
  removeHolidayAction,
  setAllocationAction,
  undoRemoveHolidayAction,
} from "@/app/(app)/leave-settings/actions";

// Undo for a removed holiday (006 spec R-2, Story 2 check 3; plan T023–T025, found missing in the
// QA pass T081). The remove lands on the settings page with the removed name and date, so the
// notice can offer Undo. Undo is the existing add: the guard asks leave.configure first, then
// addHoliday writes the holiday and its own log row. A refused add lands with a plain notice.

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  getHoliday: vi.fn(),
  addHoliday: vi.fn(),
  editHoliday: vi.fn(),
  removeHoliday: vi.fn(),
  restoreHoliday: vi.fn(),
  setAllocationForEveryone: vi.fn(),
  getConfig: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize }));
vi.mock("@/lib/data/leave", () => ({ getHoliday: mocks.getHoliday }));
vi.mock("@/lib/data/leave-settings-changes", () => ({
  addHoliday: mocks.addHoliday,
  addLeaveType: vi.fn(),
  editHoliday: mocks.editHoliday,
  editLeaveType: vi.fn(),
  removeHoliday: mocks.removeHoliday,
  restoreHoliday: mocks.restoreHoliday,
  setAllocationForEveryone: mocks.setAllocationForEveryone,
}));
vi.mock("@/lib/config", () => ({ getConfig: mocks.getConfig }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const GRANT = { standIn: "leave.configure" };
const HOLIDAY = { id: "h1", holidayDate: "2026-01-26", name: "Republic Day & Co" };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getConfig.mockReturnValue({ COMPANY_TIME_ZONE: "Asia/Kolkata" });
  mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: "hr" } });
  mocks.getHoliday.mockResolvedValue(HOLIDAY);
  mocks.removeHoliday.mockResolvedValue({ ok: true });
  mocks.addHoliday.mockResolvedValue({ ok: true });
  mocks.restoreHoliday.mockResolvedValue({ ok: true });
});

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

describe("removeHolidayAction", () => {
  it("asks the guard first, removes once, and lands with the removed date only (the name comes from the log)", async () => {
    await removeHolidayAction("h1", {}, new FormData());

    expect(mocks.authorize).toHaveBeenCalledWith("leave.configure", { kind: "none" });
    expect(mocks.removeHoliday).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/leave-settings?tab=holidays&year=2026&notice=holiday_removed&date=2026-01-26"));
  });

  it("returns a refusal without a redirect", async () => {
    mocks.removeHoliday.mockResolvedValue({ ok: false, formError: "holiday_not_found" });
    const state = await removeHolidayAction("h1", {}, new FormData());
    expect(state).toEqual({ formError: "holiday_not_found" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("undoRemoveHolidayAction", () => {
  it("restores through the guard and restoreHoliday with the date only, then lands on its year", async () => {
    await undoRemoveHolidayAction(form({ holidayDate: "2026-01-26", name: "Made Up Day" }));

    expect(mocks.authorize).toHaveBeenCalledWith("leave.configure", { kind: "none" });
    expect(mocks.restoreHoliday).toHaveBeenCalledTimes(1);
    // The name in the form is never read: restoreHoliday takes the name from the removal's log row.
    expect(mocks.restoreHoliday.mock.calls[0].slice(0, 3)).toEqual([GRANT, "2026-01-26", expect.any(String)]);
    expect(mocks.restoreHoliday.mock.calls[0][3]).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(mocks.addHoliday).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/leave-settings?tab=holidays&year=2026&notice=holiday_restored");
  });

  it("restores nothing when the guard refuses", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });
    await undoRemoveHolidayAction(form({ holidayDate: "2026-01-26" }));
    expect(mocks.restoreHoliday).not.toHaveBeenCalled();
    expect(mocks.addHoliday).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/leave-settings?tab=holidays&notice=holiday_restore_refused");
  });

  it("lands with a plain notice when there is nothing to restore (no removal of hers for that date)", async () => {
    mocks.restoreHoliday.mockResolvedValue({ ok: false, fieldErrors: {}, formError: "holiday_not_found" });
    await undoRemoveHolidayAction(form({ holidayDate: "2026-01-26" }));
    expect(mocks.redirect).toHaveBeenCalledWith("/leave-settings?tab=holidays&year=2026&notice=holiday_restore_refused");
  });
});

// Add, edit and remove a holiday answer a dialog over the Holidays tab (006 Story 11 check 18; task
// T134). Each asks the guard first. A refusal comes back as form state, never a redirect. A save
// lands on the Holidays tab of the holiday's year, the one page these dialogs open on, so no `from`
// is read. No address of a deleted page (/leave-settings/holidays/...) is named.
const DELETED = /\/approvals\/[^/?]+\/(approve|reject)|\/my-leave\/requests|\/leave-settings\/holidays|\/people\/[^/?]+\/contact/;

function allAddresses(): string[] {
  return [...mocks.redirect.mock.calls, ...mocks.revalidatePath.mock.calls].map((call) => String(call[0]));
}

const EMPTY = { values: {}, fieldErrors: {} };

describe("addHolidayAction in a dialog", () => {
  it("asks the guard first, adds, and lands on the Holidays tab of its year", async () => {
    await addHolidayAction(EMPTY, form({ holidayDate: "2027-01-26", name: "Republic Day", from: "https://example.com" }));

    expect(mocks.authorize).toHaveBeenCalledWith("leave.configure", { kind: "none" });
    expect(mocks.addHoliday).toHaveBeenCalledWith(GRANT, { holidayDate: "2027-01-26", name: "Republic Day" }, expect.any(String));
    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/leave-settings?tab=holidays&year=2027&notice=holiday_added"));
    expect(allAddresses().filter((a) => DELETED.test(a))).toEqual([]);
  });

  it("refused by the guard: the typed values come back, nothing added", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });
    const state = await addHolidayAction(EMPTY, form({ holidayDate: "2027-01-26", name: "R" }));
    expect(state).toEqual({ values: { holidayDate: "2027-01-26", name: "R" }, fieldErrors: {}, formError: "no_access" });
    expect(mocks.addHoliday).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("a field error comes back as form state with the typed values, no redirect", async () => {
    mocks.addHoliday.mockResolvedValue({ ok: false, fieldErrors: { holidayDate: "holiday_taken" } });
    const state = await addHolidayAction(EMPTY, form({ holidayDate: "2027-01-26", name: "R" }));
    expect(state).toMatchObject({ values: { holidayDate: "2027-01-26", name: "R" }, fieldErrors: { holidayDate: "holiday_taken" } });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  // Code review, 5 Dec 2026: a second holiday of the same year landed on the identical address, so
  // the dialog stayed open and no message showed. Each save now lands on a new address.
  it("two adds in a row land on different addresses", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));
      await addHolidayAction(EMPTY, form({ holidayDate: "2026-01-26", name: "Republic Day" }));
      vi.setSystemTime(new Date("2026-12-05T10:00:05Z"));
      await addHolidayAction(EMPTY, form({ holidayDate: "2026-08-15", name: "Independence Day" }));
    } finally {
      vi.useRealTimers();
    }
    const [first, second] = mocks.redirect.mock.calls.map((call) => call[0]);
    expect(first).not.toBe(second);
  });
});

describe("editHolidayAction in a dialog", () => {
  it("asks the guard first, saves, and lands on the Holidays tab of its year", async () => {
    mocks.editHoliday.mockResolvedValue({ ok: true, id: "h1", changed: true });
    await editHolidayAction("h1", EMPTY, form({ holidayDate: "2026-01-27", name: "Republic Day" }));

    expect(mocks.authorize).toHaveBeenCalledWith("leave.configure", { kind: "none" });
    expect(mocks.editHoliday).toHaveBeenCalledWith(GRANT, "h1", { holidayDate: "2026-01-27", name: "Republic Day" }, expect.any(String));
    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/leave-settings?tab=holidays&year=2026&notice=holiday_saved"));
    expect(allAddresses().filter((a) => DELETED.test(a))).toEqual([]);
  });

  it("nothing changed: the Holidays tab with no notice", async () => {
    mocks.editHoliday.mockResolvedValue({ ok: true, id: "h1", changed: false });
    await editHolidayAction("h1", EMPTY, form({ holidayDate: "2026-01-26", name: "Republic Day" }));
    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/leave-settings?tab=holidays&year=2026"));
  });

  it("a refusal comes back as form state, no redirect", async () => {
    mocks.editHoliday.mockResolvedValue({ ok: false, fieldErrors: {}, formError: "holiday_not_found" });
    const state = await editHolidayAction("h1", EMPTY, form({ holidayDate: "2026-01-26", name: "R" }));
    expect(state).toMatchObject({ values: { holidayDate: "2026-01-26", name: "R" }, formError: "holiday_not_found" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("removeHolidayAction in a dialog", () => {
  it("refused by the guard: form state, nothing read or removed", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });
    const state = await removeHolidayAction("h1", {}, new FormData());
    expect(state).toEqual({ formError: "no_access" });
    expect(mocks.getHoliday).not.toHaveBeenCalled();
    expect(mocks.removeHoliday).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("a holiday that is gone: form state, no redirect", async () => {
    mocks.getHoliday.mockResolvedValue(null);
    const state = await removeHolidayAction("h1", {}, new FormData());
    expect(state).toEqual({ formError: "holiday_not_found" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("names no deleted page", async () => {
    await removeHolidayAction("h1", {}, new FormData());
    expect(allAddresses().filter((a) => DELETED.test(a))).toEqual([]);
  });
});

// Leave settings has three tabs (006 spec check 35, owner, 5 Dec 2026): Leave types, Allocations and
// Holidays. Setting days for everyone happens on the Allocations tab and lands back on it.
describe("setAllocationAction on the Allocations tab", () => {
  it("asks the guard first, sets the days, and lands back on the Allocations tab with its notice", async () => {
    mocks.setAllocationForEveryone.mockResolvedValue({ ok: true });
    await setAllocationAction({ values: {}, fieldErrors: {} }, form({ leaveTypeId: "t1", year: "2026", days: "12" }));
    expect(mocks.authorize).toHaveBeenCalledWith("leave.configure", { kind: "none" });
    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/leave-settings?tab=allocations&notice=days_set"));
  });
});
