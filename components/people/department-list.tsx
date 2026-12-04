import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DIRECTORY_TEXT, peopleCount, worksHere } from "@/components/people/text";

type Department = { id: string; name: string; count: number };

/** The directory's opening view: how many people work here, and each department with its number. */
export function DepartmentList({ departments }: { departments: Department[] }) {
  const total = departments.reduce((sum, { count }) => sum + count, 0);
  if (total === 0) return <EmptyState title={DIRECTORY_TEXT.empty} headingLevel={2} />;

  return (
    <VStack gap={4}>
      <Text as="p">{worksHere(total)}</Text>
      <VStack maxWidth={640}>
        <List hasDividers edge="flush" header={<Heading level={2}>{DIRECTORY_TEXT.browseHeading}</Heading>}>
          {departments.map(({ id, name, count }) => (
            <ListItem
              key={id}
              label={
                <Link href={`/people?department=${id}`} hasUnderline>
                  {name}
                </Link>
              }
              endContent={<Text type="supporting">{peopleCount(count)}</Text>}
            />
          ))}
        </List>
      </VStack>
    </VStack>
  );
}
