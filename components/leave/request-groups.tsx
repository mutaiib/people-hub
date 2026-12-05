import { EmptyList } from "@/components/ui/states";
import { RequestTable, type RequestRow } from "@/components/leave/request-table";
import { REQUEST_GROUP_TEXT } from "@/components/leave/text";

type TableProps = Pick<React.ComponentProps<typeof RequestTable>, "waitingFor" | "rowAction"> & { showCancel?: boolean };

export type RequestGroup = "waiting" | "coming" | "past";

/** A person's requests split into waiting, coming (soonest first) and past (latest first). */
export function splitRequests(requests: RequestRow[], today: string) {
  const byStart = (a: RequestRow, b: RequestRow) => a.startDate.localeCompare(b.startDate);
  const coming = requests.filter((r) => r.status === "approved" && r.endDate >= today).sort(byStart);
  const waiting = requests.filter((r) => r.status === "pending").sort(byStart);
  const past = requests.filter((r) => !coming.includes(r) && !waiting.includes(r)).sort((a, b) => byStart(b, a));
  return { coming, waiting, past };
}

/**
 * One group of a person's requests, the body of a tab (006 Story 11 checks 24 and 38). With no rows
 * it says so in one quiet line. It reads nothing.
 */
export function RequestGroupList({
  group,
  rows,
  today,
  showCancel = false,
  ...table
}: { group: RequestGroup; rows: RequestRow[]; today: string } & TableProps) {
  const text = REQUEST_GROUP_TEXT[group];
  if (rows.length === 0)
    return <EmptyList title={text.empty} icon={group === "waiting" ? "inbox" : "calendar"} />;
  return (
    <RequestTable
      {...table}
      {...(showCancel ? { showCancel: true as const, today } : { showCancel: false as const })}
      inCard
      requests={rows}
      caption={text.heading}
      emptyText={text.empty}
    />
  );
}
