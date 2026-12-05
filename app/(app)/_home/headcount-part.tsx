import { VStack } from "@astryxdesign/core/VStack";
import { HEADCOUNT_TEXT } from "@/components/home/text";
import { CountBars } from "@/components/ui/count-bars";
import { EmptyList } from "@/components/ui/states";
import type { Grant } from "@/lib/auth/guard";
import { loadHeadcount } from "@/app/(app)/_home/reads";

/**
 * Home, "Headcount": one bar per department (the total is in the figure cards above), largest first in the data's order.
 * Each department links to People filtered by it. One colour; every number is text.
 */
export async function HeadcountPart({ grant }: { grant: Grant }) {
  const { rows } = await loadHeadcount(grant);

  return (
    <VStack gap={3}>
      {rows.length === 0 ? (
        <EmptyList title={HEADCOUNT_TEXT.empty} />
      ) : (
        <CountBars
          label={HEADCOUNT_TEXT.caption}
          rows={rows.map((row) => ({
            id: row.departmentId,
            name: row.name,
            count: row.count,
            href: `/people?department=${row.departmentId}`,
          }))}
        />
      )}
    </VStack>
  );
}
