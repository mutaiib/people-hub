import { DIRECTORY_TEXT, COMMON_TEXT, STATUS_LABELS } from "@/components/people/text";
import { authorize } from "@/lib/auth/guard";
import { EXPORT_LIMIT, listDepartments, listDirectory } from "@/lib/data/people";
import { toCsv } from "@/lib/domain/csv";
import { parseDirectoryQuery } from "@/lib/domain/directory-query";

// People list as CSV: /people/export (006 Story 9 check 8; PRD ER-2). The same people and the same
// six columns as the /people screen (the join date as YYYY-MM-DD, so a spreadsheet can sort it),
// with the same search and filters from the address.
// HR only: the server asks for employee.create (HR Admin, no target), as the Add employee button does.
// Every match, not only the first page (PRD ER-2; 006 T151), in one read with the screen's grant,
// filter and fields, so the list can't change between pages; at most EXPORT_LIMIT rows.

function refused(): Response {
  return new Response("You can't download the people list.", { status: 403 });
}

export async function GET(request: Request): Promise<Response> {
  const listGate = await authorize("employee.list", { kind: "none" });
  if (!listGate.ok) return refused();
  const hrGate = await authorize("employee.create", { kind: "none" });
  if (!hrGate.ok) return refused();

  const departments = await listDepartments(listGate.grant);
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const query = parseDirectoryQuery(
    params,
    departments.map(({ id }) => id),
  );
  const { rows } = await listDirectory(listGate.grant, query, { offset: 0, limit: EXPORT_LIMIT, isExport: true });

  const { columns } = DIRECTORY_TEXT;
  const csv = toCsv([
    [columns.name, columns.jobTitle, columns.department, columns.manager, columns.joined, columns.status],
    ...rows.map((row) => [
      row.fullName,
      row.jobTitle,
      row.departmentName,
      row.managerName ?? COMMON_TEXT.noManager,
      row.joinDate,
      STATUS_LABELS[row.status],
    ]),
  ]);

  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="people.csv"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
