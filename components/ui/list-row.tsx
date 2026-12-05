import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";

/**
 * A list of rows inside a card: each row is a start part, a middle that grows and an end part, with a
 * thin line between rows. Use it for short lists; use `DataList` for a table with columns.
 */
export function ListRows({ rows }: { rows: { key: string; start?: React.ReactNode; middle: React.ReactNode; end?: React.ReactNode }[] }) {
  return (
    <VStack gap={0}>
      {rows.map((row, index) => (
        <VStack key={row.key} gap={0}>
          {index > 0 ? <Divider /> : null}
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap" padding={3}>
            {row.start}
            <div className="min-w-0 flex-1">{row.middle}</div>
            {row.end}
          </HStack>
        </VStack>
      ))}
    </VStack>
  );
}
