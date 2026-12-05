import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { PeopleEmpty } from "@/components/people/empty";
import { DIRECTORY_TEXT } from "@/components/people/text";

type Department = { id: string; name: string; count: number };

/** The directory's opening view: each department as a link to its people, with its number. */
export function DepartmentList({ departments }: { departments: Department[] }) {
  const total = departments.reduce((sum, { count }) => sum + count, 0);
  if (total === 0) return <PeopleEmpty title={DIRECTORY_TEXT.empty} />;

  return (
    <Card padding={2}>
      <List hasDividers edge="flush">
        {departments.map(({ id, name, count }) => (
          <ListItem
            key={id}
            label={
              <Link href={`/people?department=${id}`} isStandalone>
                {name}
              </Link>
            }
            endContent={<Text type="supporting" hasTabularNumbers>{count}</Text>}
          />
        ))}
      </List>
    </Card>
  );
}
