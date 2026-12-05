import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

/**
 * `align: "end"` for numbers and counts: right-aligned, header and values alike. `width` (any CSS
 * width, "24%" or "12rem") fixes the column on desktop; a column without one takes what is left.
 */
type Column = { key: string; label: string; isMain?: boolean; align?: "start" | "end"; width?: string };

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
  /**
   * A narrow first column, such as a tick box, with `header` at its top. On a phone the cell sits
   * before each row's title and the header sits over the list.
   */
  lead?: { header: React.ReactNode; cell: (row: Row) => React.ReactNode };
  /** What heads the action column, such as a batch button. On a phone it sits over the list, at the end. */
  actionHeader?: React.ReactNode;
  /**
   * The action column's width on desktop. Give it, or any column's `width`, and the table lays out
   * by those widths alone, so a row leaving or a different list never moves a column.
   */
  actionWidth?: string;
};

/** The tick column's width, when a list has one. */
const LEAD_WIDTH = "3rem";

/**
 * A table from `md` up. Below `md` each row is a stacked block: the main column is its title, the
 * others are label and value, the action comes last. Nothing scrolls sideways on a phone.
 */
export function DataList<Row>({ caption, columns, rows, rowKey, renderCell, rowAction, actionLabel = "Actions", inCard = false, lead, actionHeader, actionWidth }: Props<Row>) {
  const main = columns.find((column) => column.isMain) ?? columns[0];
  const others = columns.filter((column) => column !== main);
  const isFixed = actionWidth !== undefined || columns.some((column) => column.width !== undefined);

  const list = (
    <>
      <div className={`hidden md:block ${isFixed ? "[&_table]:table-fixed" : ""}`}>
        <Table hasHover density="balanced">
          <VisuallyHidden as="caption">{caption}</VisuallyHidden>
          <TableHeader>
            <TableRow>
              {lead ? <TableHeaderCell style={{ width: LEAD_WIDTH }}>{lead.header}</TableHeaderCell> : null}
              {columns.map((column) => (
                <TableHeaderCell key={column.key} style={column.width ? { width: column.width } : undefined}>{column.align === "end" ? <HStack justify="end">{column.label}</HStack> : column.label}</TableHeaderCell>
              ))}
              {rowAction ? (
                <TableHeaderCell style={actionWidth ? { width: actionWidth } : undefined}>
                  <VisuallyHidden>{actionLabel}</VisuallyHidden>
                  {actionHeader ? <HStack justify="end">{actionHeader}</HStack> : null}
                </TableHeaderCell>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={rowKey(row)}>
                {lead ? <TableCell>{lead.cell(row)}</TableCell> : null}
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
      {lead || actionHeader ? (
        <div className="mb-4 flex items-center justify-between gap-3 md:hidden">
          {lead ? lead.header : <span />}
          {actionHeader}
        </div>
      ) : null}
      <ul aria-label={caption} className="m-0 list-none p-0 md:hidden">
        <VStack gap={4}>
          {rows.map((row, index) => (
            <VStack as="li" key={rowKey(row)} gap={0}>
              {index > 0 ? <Divider /> : null}
              <VStack gap={2} paddingBlockStart={index > 0 ? 4 : 0}>
                {lead ? (
                  <HStack gap={2} vAlign="center">
                    {lead.cell(row)}
                    <Text as="div" weight="semibold">
                      {renderCell(row, main.key)}
                    </Text>
                  </HStack>
                ) : (
                  <Text as="div" weight="semibold">
                    {renderCell(row, main.key)}
                  </Text>
                )}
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
