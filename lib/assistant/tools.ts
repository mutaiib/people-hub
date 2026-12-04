import "server-only";
import { runToolsOn, type ToolOutcome } from "@/lib/assistant/tool-core";
import { assertGrant, grantedEmployeeId, type Grant } from "@/lib/auth/guard";
import { listHolidaysOfYear, listPolicyDocuments } from "@/lib/data/assistant";
import { getLeaveOverview } from "@/lib/data/leave";

// Who may read, for the assistant's three tools (contracts/assistant.md §3).
// What the tools are and do is in tool-core.ts. This file checks the grants and hands the core the
// three real reads. Nobody's id comes from the AI: the balances read uses the person in its grant,
// and makeToolRunner makes sure that person is the one asking.

// Older imports of these two still hold.
export { TOOL_DEFS, type ToolOutcome } from "@/lib/assistant/tool-core";

/** The three grants the action made for the person asking. */
export type ToolGrants = { policy: Grant; holidays: Grant; balances: Grant };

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

  return runToolsOn(
    {
      policy: () => listPolicyDocuments(grants.policy),
      holidaysOfYear: (year) => listHolidaysOfYear(grants.holidays, year),
      balances: async (year) => {
        const overview = await getLeaveOverview(grants.balances, year);
        // The card's five numbers and its name only: no request, date, reason, status, name or id.
        return overview.cards.map((card) => ({
          leave_type: card.name,
          allocated: card.allocated,
          used: card.used,
          pending: card.pending,
          available: card.available,
        }));
      },
    },
    today,
  );
}
