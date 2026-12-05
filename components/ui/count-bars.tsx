import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export type CountRow = {
  id: string;
  name: string;
  count: number;
  href: string;
};

/**
 * Ranked bars, largest first, one hue (dataviz: compare parts on one baseline): a linked name, a
 * bar sized to the largest, the count and its share of the total. The bar is decoration; the
 * numbers beside it carry the values. Used by Home's Headcount and the People page.
 */
export function CountBars({
  rows,
  label,
}: {
  rows: CountRow[];
  label: string;
}) {
  const sorted = [...rows].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
  const largest = sorted[0]?.count ?? 0;
  const total = sorted.reduce((sum, row) => sum + row.count, 0);
  return (
    <VStack as="ul" gap={2} aria-label={label}>
      {sorted.map((row) => (
        <VStack as="li" key={row.id} gap={0}>
          <HStack gap={3} vAlign="center">
            <div className="w-28 shrink-0 truncate">
              <Link href={row.href} isStandalone>
                {row.name}
              </Link>
            </div>
            <span aria-hidden="true" className="block min-w-0 flex-1">
              {row.count > 0 && largest > 0 ? (
                <span
                  className="block h-2 rounded-r-full"
                  style={{
                    width: `${(row.count / largest) * 100}%`,
                    backgroundColor: "var(--color-accent)",
                  }}
                />
              ) : null}
            </span>
            <HStack width={72} justify="end" gap={2}>
              <Text hasTabularNumbers>{row.count}</Text>
              <Text type="supporting" hasTabularNumbers>
                {total > 0 ? `${Math.round((row.count / total) * 100)}%` : ""}
              </Text>
            </HStack>
          </HStack>
        </VStack>
      ))}
    </VStack>
  );
}
