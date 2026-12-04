import { beforeEach, describe, expect, it, vi } from "vitest";
import { runToolsOn, type BalanceRow, type ToolOutcome, type ToolReads } from "@/lib/assistant/tool-core";

// The tool core (contracts/assistant.md §3, "get_holidays through runToolsOn" and "runToolsOn";
// task T047). What a tool is and does, with no grant: runToolsOn(reads, today) is handed three
// reads and checks each input itself. Every date and year in a result is worked out by the date
// rules of §10, never by the AI.
//
// Three plain fake reads over a fixed list. No module is mocked: the core imports nothing from
// lib/data/ or lib/auth/, so there is nothing to mock.

const TODAY = "2026-12-04";

/** The holiday list: 26 January and 25 December in 2026; 26 January, 10, 23 and 26 March in 2027. */
const HOLIDAYS = [
  { date: "2026-01-26", name: "Republic Day" },
  { date: "2026-12-25", name: "Christmas Day" },
  { date: "2027-01-26", name: "Republic Day" },
  { date: "2027-03-10", name: "Id-ul-Fitr" },
  { date: "2027-03-23", name: "Holi" },
  { date: "2027-03-26", name: "Good Friday" },
];

const fakes = {
  policy: vi.fn<ToolReads["policy"]>(),
  holidaysOfYear: vi.fn<ToolReads["holidaysOfYear"]>(),
  balances: vi.fn<ToolReads["balances"]>(),
};

const reads: ToolReads = {
  policy: () => fakes.policy(),
  holidaysOfYear: (year) => fakes.holidaysOfYear(year),
  balances: (year) => fakes.balances(year),
};

beforeEach(() => {
  fakes.policy.mockReset();
  fakes.policy.mockResolvedValue([]);
  fakes.holidaysOfYear.mockReset();
  // Like the real read: that year's rows only, in date order, each a fresh copy.
  fakes.holidaysOfYear.mockImplementation(async (year) =>
    HOLIDAYS.filter((day) => day.date.startsWith(`${year}-`)).map((day) => ({ ...day })),
  );
  fakes.balances.mockReset();
  fakes.balances.mockResolvedValue([]);
});

async function run(name: string, input: unknown, today = TODAY): Promise<ToolOutcome> {
  return runToolsOn(reads, today)(name, input);
}

/** The JSON content of an ok outcome, read back. */
function contentOf(outcome: ToolOutcome): Record<string, unknown> {
  expect(outcome.ok).toBe(true);
  return JSON.parse(outcome.content) as Record<string, unknown>;
}

/** A get_holidays call: ok, source holidays, and its content read back. */
async function holidays(input: unknown, today = TODAY): Promise<Record<string, unknown>> {
  const outcome = await run("get_holidays", input, today);
  expect(outcome).toMatchObject({ ok: true, source: "holidays" });
  return contentOf(outcome);
}

/** The years the holidays read was asked for, in order. */
function yearsRead(): unknown[] {
  return fakes.holidaysOfYear.mock.calls.map((call) => call[0]);
}

function expectNoRead(): void {
  expect(fakes.policy).not.toHaveBeenCalled();
  expect(fakes.holidaysOfYear).not.toHaveBeenCalled();
  expect(fakes.balances).not.toHaveBeenCalled();
}

function row(leave_type: string, allocated: number | null, used: number, pending: number, available: number | null): BalanceRow {
  return { leave_type, allocated, used, pending, available };
}

// ---------------------------------------------------------------------------------------------

describe("get_holidays through runToolsOn: one date", () => {
  it("month 1, day 26, no year → 26 January 2027, chosen by the server, a Tuesday and Republic Day; read for 2027 only", async () => {
    const content = await holidays({ year: null, month: 1, day: 26 });

    expect(content).toEqual({
      real_date: true,
      date: "2027-01-26",
      year: 2027,
      year_chosen_by: "server",
      weekday: "Tuesday",
      is_weekend: false,
      is_holiday: true,
      holiday_name: "Republic Day",
      list_has_year: true,
    });
    expect(yearsRead()).toEqual([2027]);
  });

  it("month 12, day 25 → 25 December 2026, a holiday", async () => {
    const content = await holidays({ year: null, month: 12, day: 25 });

    expect(content).toMatchObject({
      real_date: true,
      date: "2026-12-25",
      year: 2026,
      year_chosen_by: "server",
      is_holiday: true,
      holiday_name: "Christmas Day",
    });
    expect(yearsRead()).toEqual([2026]);
  });

  it("month 12, day 4 (today) → 4 December 2026, a Friday, not a holiday, holiday_name null", async () => {
    const content = await holidays({ year: null, month: 12, day: 4 });

    expect(content).toEqual({
      real_date: true,
      date: "2026-12-04",
      year: 2026,
      year_chosen_by: "server",
      weekday: "Friday",
      is_weekend: false,
      is_holiday: false,
      holiday_name: null,
      list_has_year: true,
    });
  });

  it("month 12, day 3 (yesterday) → 3 December 2027", async () => {
    const content = await holidays({ year: null, month: 12, day: 3 });

    expect(content).toMatchObject({ real_date: true, date: "2027-12-03", year: 2027, year_chosen_by: "server" });
    expect(yearsRead()).toEqual([2027]);
  });

  it("a year given: year 2026, month 1, day 26 → 26 January 2026, chosen by the question, though that day has passed", async () => {
    const content = await holidays({ year: 2026, month: 1, day: 26 });

    expect(content).toMatchObject({
      real_date: true,
      date: "2026-01-26",
      year: 2026,
      year_chosen_by: "question",
      is_holiday: true,
      holiday_name: "Republic Day",
    });
    expect(yearsRead()).toEqual([2026]);
  });

  it("a weekend: month 1, day 30 → 30 January 2027, a Saturday, is_weekend true, not a holiday", async () => {
    const content = await holidays({ year: null, month: 1, day: 30 });

    expect(content).toMatchObject({
      real_date: true,
      date: "2027-01-30",
      weekday: "Saturday",
      is_weekend: true,
      is_holiday: false,
      holiday_name: null,
    });
  });
});

describe("get_holidays through runToolsOn: a year with no list", () => {
  it("month 2, day 29 → 29 February 2028, list_has_year false, not a holiday", async () => {
    const content = await holidays({ year: null, month: 2, day: 29 });

    expect(content).toMatchObject({
      real_date: true,
      date: "2028-02-29",
      year: 2028,
      year_chosen_by: "server",
      is_holiday: false,
      holiday_name: null,
      list_has_year: false,
    });
    expect(yearsRead()).toEqual([2028]);
  });

  it("year 2030, month 1, day 26 → list_has_year false", async () => {
    const content = await holidays({ year: 2030, month: 1, day: 26 });

    expect(content).toMatchObject({ date: "2030-01-26", year_chosen_by: "question", is_holiday: false, list_has_year: false });
  });
});

describe("get_holidays through runToolsOn: no real date", () => {
  it("month 2, day 30 → real_date false, and the read was asked for 2026", async () => {
    const content = await holidays({ year: null, month: 2, day: 30 });

    expect(content).toEqual({ real_date: false, month: 2, day: 30, year: 2026, list_has_year: true });
    expect(yearsRead()).toEqual([2026]);
  });

  it("year 2027, month 2, day 29 → real_date false, read for 2027", async () => {
    const content = await holidays({ year: 2027, month: 2, day: 29 });

    expect(content).toEqual({ real_date: false, month: 2, day: 29, year: 2027, list_has_year: true });
    expect(yearsRead()).toEqual([2027]);
  });
});

describe("get_holidays through runToolsOn: a month", () => {
  it("month 3 → 2027, chosen by the server, and exactly the three March holidays, each with its weekday", async () => {
    const content = await holidays({ year: null, month: 3, day: null });

    expect(content).toEqual({
      year: 2027,
      year_chosen_by: "server",
      month: 3,
      list_has_year: true,
      holidays: [
        { date: "2027-03-10", name: "Id-ul-Fitr", weekday: "Wednesday" },
        { date: "2027-03-23", name: "Holi", weekday: "Tuesday" },
        { date: "2027-03-26", name: "Good Friday", weekday: "Friday" },
      ],
    });
    expect(yearsRead()).toEqual([2027]);
  });

  it("month 12 → 2026 and Christmas Day only", async () => {
    const content = await holidays({ year: null, month: 12, day: null });

    expect(content).toEqual({
      year: 2026,
      year_chosen_by: "server",
      month: 12,
      list_has_year: true,
      holidays: [{ date: "2026-12-25", name: "Christmas Day", weekday: "Friday" }],
    });
  });

  it("with today = '2026-03-15', month 3 → 2026", async () => {
    const content = await holidays({ year: null, month: 3, day: null }, "2026-03-15");

    expect(content).toMatchObject({ year: 2026, year_chosen_by: "server", month: 3, holidays: [] });
    expect(yearsRead()).toEqual([2026]);
  });
});

describe("get_holidays through runToolsOn: a year", () => {
  it("year 2027 → all four holidays of 2027, each with date, name and weekday", async () => {
    const content = await holidays({ year: 2027, month: null, day: null });

    expect(content).toEqual({
      year: 2027,
      year_chosen_by: "question",
      list_has_year: true,
      holidays: [
        { date: "2027-01-26", name: "Republic Day", weekday: "Tuesday" },
        { date: "2027-03-10", name: "Id-ul-Fitr", weekday: "Wednesday" },
        { date: "2027-03-23", name: "Holi", weekday: "Tuesday" },
        { date: "2027-03-26", name: "Good Friday", weekday: "Friday" },
      ],
    });
    expect(yearsRead()).toEqual([2027]);
  });

  it("year 2031 → holidays [] and list_has_year false", async () => {
    const content = await holidays({ year: 2031, month: null, day: null });

    expect(content).toEqual({ year: 2031, year_chosen_by: "question", list_has_year: false, holidays: [] });
  });
});

describe("get_holidays through runToolsOn: nothing given", () => {
  it.each([
    ["all three null", { year: null, month: null, day: null }],
    ["an empty object (a missing field counts as null)", {}],
    ["null as the whole input", null],
  ])("%s → from today to the end of next year, read for 2026 and 2027, starting with 25 December 2026", async (_label, input) => {
    const content = await holidays(input);

    expect(content).toEqual({
      from: "2026-12-04",
      to: "2027-12-31",
      holidays: [
        { date: "2026-12-25", name: "Christmas Day", weekday: "Friday" },
        { date: "2027-01-26", name: "Republic Day", weekday: "Tuesday" },
        { date: "2027-03-10", name: "Id-ul-Fitr", weekday: "Wednesday" },
        { date: "2027-03-23", name: "Holi", weekday: "Tuesday" },
        { date: "2027-03-26", name: "Good Friday", weekday: "Friday" },
      ],
    });
    expect(yearsRead()).toEqual([2026, 2027]);
    const dates = (content.holidays as { date: string }[]).map((day) => day.date);
    expect(dates[0]).toBe("2026-12-25");
    expect(dates.every((date) => date >= TODAY)).toBe(true);
  });

  it("an empty list is a valid result", async () => {
    fakes.holidaysOfYear.mockResolvedValue([]);

    const content = await holidays({ year: null, month: null, day: null });

    expect(content).toEqual({ from: "2026-12-04", to: "2027-12-31", holidays: [] });
  });
});

describe("get_holidays through runToolsOn: bad input", () => {
  const YEAR = "year must be a whole number from 2000 to 2100, or null";
  const MONTH = "month must be a whole number from 1 to 12, or null";
  const DAY = "day must be a whole number from 1 to 31, or null";
  const DAY_NEEDS_MONTH = "day needs a month";

  it.each([
    ["a year as text", { year: "2027" }, YEAR],
    ["a year that is not whole", { year: 2027.5 }, YEAR],
    ["a year before 2000", { year: 1999 }, YEAR],
    ["month 13", { month: 13 }, MONTH],
    ["month 0", { month: 0 }, MONTH],
    ["day 32", { day: 32 }, DAY],
    ["day 5 with no month", { day: 5 }, DAY_NEEDS_MONTH],
  ])("refuses %s, with its message and no read", async (_label, input, message) => {
    const outcome = await run("get_holidays", input);

    expect(outcome).toEqual({ ok: false, content: message });
    expectNoRead();
  });
});

describe("get_holidays through runToolsOn: extra input", () => {
  it("employee_id and name are ignored and reach no read", async () => {
    const plain = await holidays({ year: null, month: 1, day: 26 });
    fakes.holidaysOfYear.mockClear();

    const content = await holidays({
      year: null,
      month: 1,
      day: 26,
      employee_id: "c4d5e6f7-a8b9-4c0d-9e1f-2a3b4c5d6e7f",
      name: "Arjun Mehta",
    });

    expect(content).toEqual(plain);
    expect(fakes.holidaysOfYear.mock.calls).toEqual([[2027]]);
    expect(JSON.stringify(content)).not.toContain("Arjun");
  });
});

// ---------------------------------------------------------------------------------------------
// runToolsOn: the policy and balances cases of makeToolRunner, through the core with fake reads.

describe("runToolsOn: get_leave_policy", () => {
  it("gives one document with source policy, its title and text in the content", async () => {
    fakes.policy.mockResolvedValue([{ title: "Blorp leave", text: "Everyone gets 9 frims." }]);

    const outcome = await run("get_leave_policy", {});

    expect(outcome).toMatchObject({ ok: true, source: "policy" });
    expect(contentOf(outcome)).toEqual({ documents: [{ title: "Blorp leave", text: "Everyone gets 9 frims." }] });
    expect(fakes.policy).toHaveBeenCalledTimes(1);
  });

  it("gives source null and an empty list when there is no document", async () => {
    const outcome = await run("get_leave_policy", {});

    expect(outcome).toEqual({ ok: true, source: null, content: '{"documents":[]}' });
  });
});

describe("runToolsOn: get_my_leave_balances", () => {
  it("this_year on 2026-12-04: reads 2026", async () => {
    const outcome = await run("get_my_leave_balances", { year: "this_year" });

    expect(fakes.balances.mock.calls).toEqual([[2026]]);
    expect(outcome).toMatchObject({ ok: true, source: "balances" });
  });

  it("next_year on 2026-12-04: reads 2027", async () => {
    await run("get_my_leave_balances", { year: "next_year" });

    expect(fakes.balances.mock.calls).toEqual([[2027]]);
  });

  it("next_year on 2026-12-31: reads 2027", async () => {
    await run("get_my_leave_balances", { year: "next_year" }, "2026-12-31");

    expect(fakes.balances.mock.calls).toEqual([[2027]]);
  });

  it.each([
    ["a year as a number", { year: 2026 }],
    ["no year", {}],
  ])("refuses %s, with no read", async (_label, input) => {
    const outcome = await run("get_my_leave_balances", input);

    expect(outcome).toEqual({ ok: false, content: 'year must be "this_year" or "next_year"' });
    expectNoRead();
  });

  it("gives one entry per row, in order, with the five fields only", async () => {
    fakes.balances.mockResolvedValue([row("Annual", 18, 3, 2, 13), row("Sick", 12, 0, 0, 12), row("Unpaid", null, 1, 0, null)]);

    const outcome = await run("get_my_leave_balances", { year: "this_year" });

    expect(contentOf(outcome)).toEqual({
      year: 2026,
      balances: [
        { leave_type: "Annual", allocated: 18, used: 3, pending: 2, available: 13 },
        { leave_type: "Sick", allocated: 12, used: 0, pending: 0, available: 12 },
        { leave_type: "Unpaid", allocated: null, used: 1, pending: 0, available: null },
      ],
    });
  });

  it("writes null for a row with no yearly limit", async () => {
    fakes.balances.mockResolvedValue([row("Unpaid", null, 2, 0, null)]);

    const outcome = await run("get_my_leave_balances", { year: "this_year" });

    expect(outcome.content).toContain('"allocated":null');
  });

  it("passes a negative available through unchanged", async () => {
    fakes.balances.mockResolvedValue([row("Casual", 6, 7.5, 0, -1.5)]);

    const outcome = await run("get_my_leave_balances", { year: "this_year" });

    expect(contentOf(outcome)).toEqual({
      year: 2026,
      balances: [{ leave_type: "Casual", allocated: 6, used: 7.5, pending: 0, available: -1.5 }],
    });
  });

  it("puts no other field in the content, even when a read gives one", async () => {
    const extra = { ...row("Annual", 18, 3, 0, 15), leaveTypeId: "type-of-Annual", reason: "Zorblat family visit" };
    fakes.balances.mockResolvedValue([extra]);

    const outcome = await run("get_my_leave_balances", { year: "this_year" });

    const content = contentOf(outcome) as { balances: Record<string, unknown>[] };
    expect(Object.keys(content).sort()).toEqual(["balances", "year"]);
    expect(Object.keys(content.balances[0]).sort()).toEqual(["allocated", "available", "leave_type", "pending", "used"]);
    expect(outcome.content).not.toContain("type-of-");
    expect(outcome.content).not.toContain("Zorblat");
  });

  it("ignores extra input: the read gets the year and nothing else", async () => {
    const outcome = await run("get_my_leave_balances", {
      year: "this_year",
      employee_id: "c4d5e6f7-a8b9-4c0d-9e1f-2a3b4c5d6e7f",
      name: "Arjun Mehta",
    });

    expect(outcome.ok).toBe(true);
    expect(fakes.balances.mock.calls).toEqual([[2026]]);
  });
});

describe("runToolsOn: an unknown tool", () => {
  it("get_employee: not ok, with no read", async () => {
    const outcome = await run("get_employee", { year: "this_year" });

    expect(outcome).toEqual({ ok: false, content: "There is no such tool." });
    expectNoRead();
  });
});

describe("runToolsOn: a read that rejects", () => {
  it.each([
    ["get_leave_policy", {}, fakes.policy],
    ["get_holidays", { year: 2027, month: null, day: null }, fakes.holidaysOfYear],
    ["get_my_leave_balances", { year: "this_year" }, fakes.balances],
  ] as const)("%s: the returned function rejects with that error", async (name, input, read) => {
    const failure = new Error("Snarfle: the database is down");
    read.mockRejectedValue(failure);

    await expect(run(name, input)).rejects.toBe(failure);
  });
});
