// The org chart as a tree (006 Story 11 check 39). Pure: rows in, roots out.

export type OrgPerson = { id: string; fullName: string; managerId: string | null };

/** One person on the org chart: only what the People list already shows. */
export type OrgChartRow = OrgPerson & { jobTitle: string; departmentName: string; status: string };

export type OrgNode<T extends OrgPerson> = {
  person: T;
  children: OrgNode<T>[];
  /** Everyone under this person, at any depth. */
  teamCount: number;
};

/**
 * Roots are people with no manager, or whose manager is not in the rows. Children are sorted by name.
 * A loop (which the rules forbid) cannot hang it: each person appears once, and a cycle with no way in
 * is dropped.
 */
export function buildOrgTree<T extends OrgPerson>(rows: T[]): OrgNode<T>[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const kids = new Map<string, T[]>();
  const roots: T[] = [];
  for (const row of rows) {
    if (row.managerId !== null && row.managerId !== row.id && byId.has(row.managerId)) {
      const list = kids.get(row.managerId) ?? [];
      list.push(row);
      kids.set(row.managerId, list);
    } else {
      roots.push(row);
    }
  }
  const byName = (a: T, b: T) => a.fullName.localeCompare(b.fullName) || a.id.localeCompare(b.id);
  const visited = new Set<string>();
  const make = (person: T): OrgNode<T> => {
    visited.add(person.id);
    const children = (kids.get(person.id) ?? []).sort(byName).filter((child) => !visited.has(child.id)).map(make);
    return { person, children, teamCount: children.reduce((sum, child) => sum + 1 + child.teamCount, 0) };
  };
  return roots.sort(byName).filter((root) => !visited.has(root.id)).map(make);
}
