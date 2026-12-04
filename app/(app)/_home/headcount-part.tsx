import { HStack } from "@astryxdesign/core/HStack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { HEADCOUNT_TEXT } from "@/components/home/text";
import { peopleCount } from "@/components/people/text";
import type { Grant } from "@/lib/auth/guard";
import { getHeadcount } from "@/lib/data/home";

/** Home, "Headcount by department": ranked bars in one colour, every number as text (research.md 8). */
export async function HeadcountPart({ grant }: { grant: Grant }) {
  const { total, largest, rows } = await getHeadcount(grant);
  const { columns } = HEADCOUNT_TEXT;

  return (
    <VStack gap={3}>
      <VStack gap={1}>
        <Text as="p" size="3xl" weight="semibold">
          {peopleCount(total)}
        </Text>
        <Text as="p" type="supporting">
          {HEADCOUNT_TEXT.note}
        </Text>
      </VStack>
      {rows.length === 0 ? (
        <Text as="p">{HEADCOUNT_TEXT.empty}</Text>
      ) : (
        <Table hasHover>
          <VisuallyHidden as="caption">{HEADCOUNT_TEXT.caption}</VisuallyHidden>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>{columns.department}</TableHeaderCell>
              <TableHeaderCell>{columns.people}</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.departmentId}>
                <TableCell>{row.name}</TableCell>
                <TableCell>
                  <HStack gap={3} vAlign="center">
                    <Bar count={row.count} largest={largest} />
                    <Text hasTabularNumbers>{row.count}</Text>
                  </HStack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </VStack>
  );
}

/**
 * Decoration, hidden from screen readers: the number beside it carries the value. The track has a
 * fixed width, so the bars compare and the numbers line up. Square at the start, rounded at the end.
 * Astryx has no bar that is only a mark, so this is a plain span.
 */
function Bar({ count, largest }: { count: number; largest: number }) {
  return (
    <span aria-hidden="true" className="block w-40 shrink-0">
      {count > 0 && largest > 0 ? (
        <span
          className="block h-2 rounded-r-full"
          style={{ width: `${(count / largest) * 100}%`, backgroundColor: "var(--color-accent)" }}
        />
      ) : null}
    </span>
  );
}
