import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HEADCOUNT_TEXT } from "@/components/home/text";
import { EmptyList } from "@/components/ui/states";
import type { Grant } from "@/lib/auth/guard";
import { loadHeadcount } from "@/app/(app)/_home/reads";

/**
 * Home, "Headcount": one bar per department (the total is in the figure cards above), largest first in the data's order.
 * Each department links to People filtered by it. One colour; every number is text.
 */
export async function HeadcountPart({ grant }: { grant: Grant }) {
  const { largest, rows } = await loadHeadcount(grant);

  return (
    <VStack gap={3}>
      {rows.length === 0 ? (
        <EmptyList title={HEADCOUNT_TEXT.empty} />
      ) : (
        <VStack as="ul" gap={2} aria-label={HEADCOUNT_TEXT.caption}>
          {rows.map((row) => (
            <VStack as="li" key={row.departmentId} gap={0}>
              <HStack gap={3} vAlign="center">
                <div className="w-28 shrink-0 truncate">
                  <Link href={`/people?department=${row.departmentId}`} isStandalone>
                    {row.name}
                  </Link>
                </div>
                <Bar count={row.count} largest={largest} />
                <HStack width={32} justify="end">
                  <Text hasTabularNumbers>{row.count}</Text>
                </HStack>
              </HStack>
            </VStack>
          ))}
        </VStack>
      )}
    </VStack>
  );
}

/**
 * Decoration, hidden from screen readers: the number beside it carries the value. Square at the
 * start, rounded at the end. Astryx has no bar that is only a mark, so this is a plain span.
 */
function Bar({ count, largest }: { count: number; largest: number }) {
  return (
    <span aria-hidden="true" className="block min-w-0 flex-1">
      {count > 0 && largest > 0 ? (
        <span
          className="block h-2 rounded-r-full"
          style={{ width: `${(count / largest) * 100}%`, backgroundColor: "var(--color-accent)" }}
        />
      ) : null}
    </span>
  );
}
