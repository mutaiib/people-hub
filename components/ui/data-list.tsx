import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

/** `align: "end"` for numbers and counts: right-aligned, header and values alike. */
type Column = {
  key: string;
  label: string;
  isMain?: boolean;
  align?: "start" | "end";
  /** A share of the table, e.g. "22%". When any column has one, the table keeps these widths whatever the rows hold, so nothing shifts sideways. */
  width?: string;
};

type Props<Row> = {
  /** Names the list for a screen reader. */
  caption: string;
  columns: Column[];
  rows: Row[];
  /** A stable key for each row. */
  rowKey: (row: Row) => string;
  renderCell: (row: Row, columnKey: string) => React.ReactNode;
  /** The action of a row: the last cell on desktop, the last line of the block on a phone. */
  rowAction?: (row: Row) => React.ReactNode;
  /** The visible name of the action column on desktop, for a screen reader. */
  actionLabel?: string;
  /** Draw the list in its own white card. Leave it off when the list already sits in a card. */
  inCard?: boolean;
};

/**
 * A table from `md` up. Below `md` each row is a stacked block: the main column is its title, the
 * others are label and value, the action comes last. Nothing scrolls sideways on a phone.
 */
export function DataList<Row>({ caption, columns, rows, rowKey, renderCell, rowAction, actionLabel = "Actions", inCard = false }: Props<Row>) {
  const main = columns.find((column) => column.isMain) ?? columns[0];
  const hasWidths = columns.some((column) => column.width);
  const others = columns.filter((column) => column !== main);

  const list = (
    <>
      <div className={hasWidths ? "hidden md:block [&_table]:table-fixed" : "hidden md:block"}>
        <Table hasHover density="balanced">
          <VisuallyHidden as="caption">{caption}</VisuallyHidden>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHeaderCell key={column.key} style={column.width ? { width: column.width } : undefined}>{column.align === "end" ? <HStack justify="end">{column.label}</HStack> : column.label}</TableHeaderCell>
              ))}
              {rowAction ? (
                <TableHeaderCell>
                  <VisuallyHidden>{actionLabel}</VisuallyHidden>
                </TableHeaderCell>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((column) => (
                  <TableCell key={column.key}>{column.align === "end" ? <Text as="div" type="inherit" justify="end" hasTabularNumbers>{renderCell(row, column.key)}</Text> : renderCell(row, column.key)}</TableCell>
                ))}
                {rowAction ? (
                  <TableCell>
                    <HStack justify="end">{rowAction(row)}</HStack>
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label={caption} className="m-0 list-none p-0 md:hidden">
        <VStack gap={4}>
          {rows.map((row, index) => (
            <VStack as="li" key={rowKey(row)} gap={0}>
              {index > 0 ? <Divider /> : null}
              <VStack gap={2} paddingBlockStart={index > 0 ? 4 : 0}>
                <Text as="div" weight="semibold">
                  {renderCell(row, main.key)}
                </Text>
                <MetadataList>
                  {others.map((column) => (
                    <MetadataListItem key={column.key} label={column.label}>
                      {renderCell(row, column.key)}
                    </MetadataListItem>
                  ))}
                </MetadataList>
                {rowAction ? <VStack gap={0}>{rowAction(row)}</VStack> : null}
              </VStack>
            </VStack>
          ))}
        </VStack>
      </ul>
    </>
  );
  return inCard ? <Card padding={3}>{list}</Card> : list;
}
