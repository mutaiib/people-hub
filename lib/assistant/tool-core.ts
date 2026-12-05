import "server-only";
import type { ToolDef } from "@/lib/assistant/client";
import type { SourceKey } from "@/lib/domain/assistant";
import { chooseDate, chooseMonthYear, isWeekend, weekdayOf } from "@/lib/domain/assistant-dates";

// What the assistant's three tools are and do (contracts/assistant.md §3). The definitions, the
// input checks and the results. Who may read is not decided here: this file reads only through
// the three functions it is handed, and imports nothing from lib/data/ or lib/auth/. The app hands
// it the real reads behind the grants (tools.ts); the evals hand it reads over fixed data.
// Every date and year in a result is worked out by the date rules (§10), never by the AI.

/** Exactly three, in this order. Names, descriptions and schemas as contracts/assistant.md §3. */
export const TOOL_DEFS: readonly ToolDef[] = [
  {
    type: "function",
    function: {
      name: "get_leave_policy",
      description:
        "Returns the company's leave policy documents: each one's title and full text. Use it for any question about leave rules, such as how many days people get, carry-over, half days or who approves leave.",
      parameters: { type: "object", properties: {}, required: [], additionalProperties: false },
      strict: true,
    },
  },
  {
    type: "function",
    function: {
      name: "get_holidays",
      description:
        "Looks things up in the company holiday list and works out dates. Give month and day to check one date: it returns the date, its weekday, whether it is a weekend and whether it is a company holiday, with the holiday's name. Give only a month to list that month's holidays. Give only a year to list that year's holidays. Give no year, month or day to list the holidays from today to the end of next year. Leave year null unless the question names a year: the server then chooses the next time that date or month comes. Never work out the year yourself.",
      parameters: {
        type: "object",
        properties: {
          year: {
            type: ["integer", "null"],
            description:
              "The year, only if the question names one: a number, or the year meant by 'this year' or 'next year'. Otherwise null, and the server chooses.",
          },
          month: { type: ["integer", "null"], description: "The month as a number from 1 to 12, or null." },
          day: {
            type: ["integer", "null"],
            description: "The day of the month from 1 to 31, or null. Give it only together with a month.",
          },
        },
        required: ["year", "month", "day"],
        additionalProperties: false,
      },
      strict: true,
    },
  },
  {
    type: "function",
    function: {
      name: "get_my_leave_balances",
      description:
        "Returns the leave balances of the person who is asking, and of nobody else: for each leave type, the days allocated, used, pending and available in that year. available is the days left after the pending days are taken off, as on the person's leave cards. null for allocated or available means the leave type has no yearly limit. Report these numbers as they are; never add or subtract them.",
      parameters: {
        type: "object",
        properties: { year: { type: "string", enum: ["this_year", "next_year"] } },
        required: ["year"],
        additionalProperties: false,
      },
      strict: true,
    },
  },
];

/** What one tool gives back. `content` is a JSON string when `ok`, else a plain message for the AI. */
export type ToolOutcome =
  | { ok: true; source: SourceKey | null; content: string }
  | { ok: false; content: string };

/** One leave type's balance for the person asking: the five fields the AI may see. */
export type BalanceRow = {
  leave_type: string;
  allocated: number | null;
  used: number;
  pending: number;
  available: number | null;
};

/** The three reads the core is handed. None of them takes a person. */
export type ToolReads = {
  policy(): Promise<{ title: string; text: string }[]>;
  holidaysOfYear(year: number): Promise<{ date: string; name: string }[]>;
  balances(year: number): Promise<BalanceRow[]>;
};

const HOLIDAY_YEAR_ERROR = "year must be a whole number from 2000 to 2100, or null";
const HOLIDAY_MONTH_ERROR = "month must be a whole number from 1 to 12, or null";
const HOLIDAY_DAY_ERROR = "day must be a whole number from 1 to 31, or null";
const DAY_NEEDS_MONTH = "day needs a month";
const BALANCE_YEAR_ERROR = 'year must be "this_year" or "next_year"';
const UNKNOWN_TOOL = "There is no such tool.";

/** One field of the input, or undefined. Only the fields named by a tool are ever read. */
function field(input: unknown, name: "year" | "month" | "day"): unknown {
  if (typeof input !== "object" || input === null) return undefined;
  return (input as Record<string, unknown>)[name];
}

/** A missing field counts as null. Otherwise it must be a whole number from min to max. */
function nullOrWhole(value: unknown, min: number, max: number): { ok: true; value: number | null } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (typeof value === "number" && Number.isInteger(value) && value >= min && value <= max) {
    return { ok: true, value };
  }
  return { ok: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** The list's days, each with its weekday, in date order. */
function withWeekdays(days: { date: string; name: string }[]): { date: string; name: string; weekday: string }[] {
  return [...days]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .map((day) => ({ date: day.date, name: day.name, weekday: weekdayOf(day.date) }));
}

function holidaysResult(content: object): ToolOutcome {
  return { ok: true, source: "holidays", content: JSON.stringify(content) };
}

async function getHolidays(reads: ToolReads, today: string, input: unknown): Promise<ToolOutcome> {
  const year = nullOrWhole(field(input, "year"), 2000, 2100);
  if (!year.ok) return { ok: false, content: HOLIDAY_YEAR_ERROR };
  const month = nullOrWhole(field(input, "month"), 1, 12);
  if (!month.ok) return { ok: false, content: HOLIDAY_MONTH_ERROR };
  const day = nullOrWhole(field(input, "day"), 1, 31);
  if (!day.ok) return { ok: false, content: HOLIDAY_DAY_ERROR };
  if (day.value !== null && month.value === null) return { ok: false, content: DAY_NEEDS_MONTH };

  const thisYear = Number(today.slice(0, 4));

  // One date.
  if (month.value !== null && day.value !== null) {
    const choice = chooseDate({ today, year: year.value, month: month.value, day: day.value });
    if (!choice.ok) {
      const listYear = year.value ?? thisYear;
      const list = await reads.holidaysOfYear(listYear);
      return holidaysResult({
        real_date: false,
        month: month.value,
        day: day.value,
        year: listYear,
        list_has_year: list.length > 0,
      });
    }
    const list = await reads.holidaysOfYear(choice.year);
    const holiday = list.find((entry) => entry.date === choice.date);
    return holidaysResult({
      real_date: true,
      date: choice.date,
      year: choice.year,
      year_chosen_by: choice.yearChosenBy,
      weekday: weekdayOf(choice.date),
      is_weekend: isWeekend(choice.date),
      is_holiday: holiday !== undefined,
      holiday_name: holiday?.name ?? null,
      list_has_year: list.length > 0,
    });
  }

  // One month.
  if (month.value !== null) {
    const chosen = chooseMonthYear({ today, year: year.value, month: month.value });
    const list = await reads.holidaysOfYear(chosen.year);
    const prefix = `${chosen.year}-${pad2(month.value)}-`;
    return holidaysResult({
      year: chosen.year,
      year_chosen_by: chosen.yearChosenBy,
      month: month.value,
      list_has_year: list.length > 0,
      holidays: withWeekdays(list.filter((entry) => entry.date.startsWith(prefix))),
    });
  }

  // One year.
  if (year.value !== null) {
    const list = await reads.holidaysOfYear(year.value);
    return holidaysResult({
      year: year.value,
      year_chosen_by: "question",
      list_has_year: list.length > 0,
      holidays: withWeekdays(list),
    });
  }

  // Nothing given: from today to the end of next year.
  const thisList = await reads.holidaysOfYear(thisYear);
  const nextList = await reads.holidaysOfYear(thisYear + 1);
  return holidaysResult({
    from: today,
    to: `${thisYear + 1}-12-31`,
    holidays: withWeekdays([...thisList, ...nextList].filter((entry) => entry.date >= today)),
  });
}

/**
 * The tool runner over these reads, for one question. It checks each input itself, whatever
 * `strict` promised, and reads only the fields named in §3: extra fields are ignored and never
 * passed on. A read that throws is not caught: the loop turns it into "unavailable".
 */
export function runToolsOn(reads: ToolReads, today: string): (name: string, input: unknown) => Promise<ToolOutcome> {
  const thisYear = Number(today.slice(0, 4));

  return async (name, input) => {
    switch (name) {
      case "get_leave_policy": {
        const documents = await reads.policy();
        return {
          ok: true,
          source: documents.length > 0 ? "policy" : null,
          content: JSON.stringify({ documents: documents.map((doc) => ({ title: doc.title, text: doc.text })) }),
        };
      }
      case "get_holidays":
        return getHolidays(reads, today, input);
      case "get_my_leave_balances": {
        const which = field(input, "year");
        if (which !== "this_year" && which !== "next_year") {
          return { ok: false, content: BALANCE_YEAR_ERROR };
        }
        const year = which === "this_year" ? thisYear : thisYear + 1;
        const rows = await reads.balances(year);
        // The five fields only: no request, date, reason, status, name or id.
        const balances = rows.map((row) => ({
          leave_type: row.leave_type,
          allocated: row.allocated,
          used: row.used,
          pending: row.pending,
          available: row.available,
        }));
        return { ok: true, source: "balances", content: JSON.stringify({ year, balances }) };
      }
      default:
        return { ok: false, content: UNKNOWN_TOOL };
    }
  };
}
