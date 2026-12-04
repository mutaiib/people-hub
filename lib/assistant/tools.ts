import "server-only";
import type { ToolDef } from "@/lib/assistant/client";
import { assertGrant, grantedEmployeeId, type Grant } from "@/lib/auth/guard";
import { listHolidaysOfYear, listPolicyDocuments } from "@/lib/data/assistant";
import { getLeaveOverview } from "@/lib/data/leave";
import type { SourceKey } from "@/lib/domain/assistant";

// The assistant's three tools (contracts/assistant.md §3).
// Each tool reads one thing for the person asking. The only input any tool takes is `year`.
// Nobody's id comes from the AI: the balances tool reads the person in its grant, and
// makeToolRunner makes sure that person is the one asking.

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
        "Returns the company holiday list for one calendar year: each holiday's date (YYYY-MM-DD) and name, in date order. A date that is not in the list is not a company holiday. An empty list means the list has nothing for that year yet.",
      parameters: {
        type: "object",
        properties: { year: { type: "integer", description: "The calendar year, for example 2027" } },
        required: ["year"],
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
        "Returns the leave balances of the person who is asking, and of nobody else: for each leave type, the days allocated, used, pending and available in that year. null for allocated or available means the leave type has no yearly limit. Report these numbers as they are; never add or subtract them.",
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

/** The three grants the action made for the person asking. */
export type ToolGrants = { policy: Grant; holidays: Grant; balances: Grant };

/** What one tool gives back. `content` is a JSON string when `ok`, else a plain message for the AI. */
export type ToolOutcome =
  | { ok: true; source: SourceKey | null; content: string }
  | { ok: false; content: string };

const HOLIDAY_YEAR_ERROR = "year must be a whole number from 2000 to 2100";
const BALANCE_YEAR_ERROR = 'year must be "this_year" or "next_year"';
const UNKNOWN_TOOL = "There is no such tool.";

/** The `year` field of the input, or undefined. No other field is ever read. */
function yearField(input: unknown): unknown {
  if (typeof input !== "object" || input === null) return undefined;
  return (input as { year?: unknown }).year;
}

/**
 * The tool runner for one question. Throws before anything else unless the three grants are real,
 * for the right actions, for one user, and the balances grant is for that user's own record.
 * A data function that throws is not caught: the loop turns it into "unavailable".
 */
export function makeToolRunner(
  grants: ToolGrants,
  today: string,
): (name: string, input: unknown) => Promise<ToolOutcome> {
  assertGrant(grants.policy, "assistant.read_policy");
  assertGrant(grants.holidays, "assistant.read_holidays");
  const balancesId = grantedEmployeeId(grants.balances, "leave.view");
  const askerId = grants.balances.user.id;
  // A valid grant for someone else's leave (an HR Admin's, a Manager's) is still refused here.
  if (balancesId !== askerId) {
    throw new Error("The balances grant is not for the asker's own record.");
  }
  if (grants.policy.user.id !== askerId || grants.holidays.user.id !== askerId) {
    throw new Error("The three tool grants are not all for the same user.");
  }

  const thisYear = Number(today.slice(0, 4));

  return async (name, input) => {
    switch (name) {
      case "get_leave_policy": {
        const documents = await listPolicyDocuments(grants.policy);
        return {
          ok: true,
          source: documents.length > 0 ? "policy" : null,
          content: JSON.stringify({ documents: documents.map((doc) => ({ title: doc.title, text: doc.text })) }),
        };
      }
      case "get_holidays": {
        const year = yearField(input);
        if (typeof year !== "number" || !Number.isInteger(year) || year < 2000 || year > 2100) {
          return { ok: false, content: HOLIDAY_YEAR_ERROR };
        }
        const holidays = await listHolidaysOfYear(grants.holidays, year);
        return {
          ok: true,
          source: "holidays",
          content: JSON.stringify({ year, holidays: holidays.map((day) => ({ date: day.date, name: day.name })) }),
        };
      }
      case "get_my_leave_balances": {
        const which = yearField(input);
        if (which !== "this_year" && which !== "next_year") {
          return { ok: false, content: BALANCE_YEAR_ERROR };
        }
        const year = which === "this_year" ? thisYear : thisYear + 1;
        const overview = await getLeaveOverview(grants.balances, year);
        // The card's five numbers and its name only: no request, date, reason, status, name or id.
        const balances = overview.cards.map((card) => ({
          leave_type: card.name,
          allocated: card.allocated,
          used: card.used,
          pending: card.pending,
          available: card.available,
        }));
        return { ok: true, source: "balances", content: JSON.stringify({ year, balances }) };
      }
      default:
        return { ok: false, content: UNKNOWN_TOOL };
    }
  };
}
