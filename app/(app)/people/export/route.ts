import { DIRECTORY_TEXT, COMMON_TEXT, STATUS_LABELS } from "@/components/people/text";
import { authorize } from "@/lib/auth/guard";
import { DIRECTORY_LIMIT, listDepartments, listDirectory } from "@/lib/data/people";
import type { Grant } from "@/lib/auth/guard";
import { toCsv } from "@/lib/domain/csv";
import { parseDirectoryQuery } from "@/lib/domain/directory-query";

// People list as CSV: /people/export (006 Story 9 check 8; PRD ER-2). The same people and the same
// five columns as the /people screen, with the same search and filters from the address.
// HR only: the server asks for employee.create (HR Admin, no target), as the Add employee button does.
// Every match, not only the first page (PRD ER-2; 006 T151): it reads the screen's own pages, one
// after another, with the same grant, filter and fields.

/** More pages than any company here has: a stop, should the count and the pages ever disagree. */
const MAX_PAGES = 1000;

type Filter = Parameters<typeof listDirectory>[1];

/** Every row that passes the filter, a page of DIRECTORY_LIMIT at a time, by name as on screen. */
async function everyMatch(grant: Grant, filter: Filter) {
  const all: Awaited<ReturnType<typeof listDirectory>>["rows"] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const { rows, total } = await listDirectory(grant, filter, { offset: page * DIRECTORY_LIMIT, limit: DIRECTORY_LIMIT });
    all.push(...rows);
    // A short page is the last one; so is the page that reaches the count.
    if (rows.length < DIRECTORY_LIMIT || all.length >= total) break;
  }
  return all;
}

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
  const rows = await everyMatch(listGate.grant, query);

  const { columns } = DIRECTORY_TEXT;
  const csv = toCsv([
    [columns.name, columns.jobTitle, columns.department, columns.manager, columns.status],
    ...rows.map((row) => [
      row.fullName,
      row.jobTitle,
      row.departmentName,
      row.managerName ?? COMMON_TEXT.noManager,
      STATUS_LABELS[row.status],
    ]),
  ]);

  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="people.csv"',
      "Cache-Control": "no-store",
    },
  });
}
