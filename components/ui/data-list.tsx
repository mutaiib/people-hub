import { Card } from "@astryxdesign/core/Card";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

type Column = { key: string; label: string; isMain?: boolean };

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
  const others = columns.filter((column) => column !== main);

  const list = (
    <>
      <div className="hidden md:block">
        <Table hasHover>
          <VisuallyHidden as="caption">{caption}</VisuallyHidden>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHeaderCell key={column.key}>{column.label}</TableHeaderCell>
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
                  <TableCell key={column.key}>{renderCell(row, column.key)}</TableCell>
                ))}
                {rowAction ? <TableCell>{rowAction(row)}</TableCell> : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label={caption} className="m-0 list-none p-0 md:hidden">
        <VStack gap={3}>
          {rows.map((row) => (
            <li key={rowKey(row)}>
              <VStack gap={2}>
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
                {rowAction ? <div>{rowAction(row)}</div> : null}
              </VStack>
            </li>
          ))}
        </VStack>
      </ul>
    </>
  );
  return inCard ? <Card padding={2}>{list}</Card> : list;
}
