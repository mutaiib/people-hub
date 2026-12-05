import { Card } from "@astryxdesign/core/Card";
import { CountBars } from "@/components/ui/count-bars";
import { PeopleEmpty } from "@/components/people/empty";
import { DIRECTORY_TEXT } from "@/components/people/text";

type Department = { id: string; name: string; count: number };

/** The directory's opening view: each department as a linked bar, largest first, with its number and share. */
export function DepartmentList({ departments }: { departments: Department[] }) {
  const total = departments.reduce((sum, { count }) => sum + count, 0);
  if (total === 0) return <PeopleEmpty title={DIRECTORY_TEXT.empty} />;

  return (
    <Card padding={3}>
      <CountBars
        label={DIRECTORY_TEXT.departmentsCaption}
        rows={departments.map(({ id, name, count }) => ({
          id,
          name,
          count,
          href: `/people?department=${id}`,
        }))}
      />
    </Card>
  );
}
