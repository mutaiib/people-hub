import { beforeEach, describe, expect, it, vi } from "vitest";
import { removeHolidayAction, undoRemoveHolidayAction } from "@/app/(app)/leave-settings/actions";

// Undo for a removed holiday (006 spec R-2, Story 2 check 3; plan T023–T025, found missing in the
// QA pass T081). The remove lands on the settings page with the removed name and date, so the
// notice can offer Undo. Undo is the existing add: the guard asks leave.configure first, then
// addHoliday writes the holiday and its own log row. A refused add lands with a plain notice.

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  getHoliday: vi.fn(),
  addHoliday: vi.fn(),
  removeHoliday: vi.fn(),
  restoreHoliday: vi.fn(),
  getConfig: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize }));
vi.mock("@/lib/data/leave", () => ({ getHoliday: mocks.getHoliday }));
vi.mock("@/lib/data/leave-settings-changes", () => ({
  addHoliday: mocks.addHoliday,
  addLeaveType: vi.fn(),
  editHoliday: vi.fn(),
  editLeaveType: vi.fn(),
  removeHoliday: mocks.removeHoliday,
  restoreHoliday: mocks.restoreHoliday,
  setAllocationForEveryone: vi.fn(),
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
    expect(mocks.redirect).toHaveBeenCalledWith("/leave-settings?tab=holidays&year=2026&notice=holiday_removed&date=2026-01-26");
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
