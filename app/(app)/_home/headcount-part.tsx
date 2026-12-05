import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HEADCOUNT_TEXT } from "@/components/home/text";
import { peopleCount } from "@/components/people/text";
import { DataList } from "@/components/ui/data-list";
import { EmptyList } from "@/components/ui/states";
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
        <EmptyList title={HEADCOUNT_TEXT.empty} why={HEADCOUNT_TEXT.emptyWhy} />
      ) : (
        <DataList
          caption={HEADCOUNT_TEXT.caption}
          columns={[
            { key: "department", label: columns.department, isMain: true },
            { key: "people", label: columns.people },
          ]}
          rows={rows}
          rowKey={(row) => row.departmentId}
          renderCell={(row, key) =>
            key === "department" ? (
              row.name
            ) : (
              <HStack gap={3} vAlign="center">
                <Bar count={row.count} largest={largest} />
                <Text hasTabularNumbers>{row.count}</Text>
              </HStack>
            )
          }
        />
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
