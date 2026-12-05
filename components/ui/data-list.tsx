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
type Column = {
  key: string;
  label: string;
  isMain?: boolean;
  align?: "start" | "end";
  width?: string;
  /**
   * A column of lower value that the table leaves out at tablet widths (768–1100 px), so the others
   * keep their words whole (006 Story 12 check 26). The stacked phone list still shows it.
   */
  isWide?: boolean;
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
  /**
   * A narrow first column, such as a tick box, with `header` at its top. Desktop only: a phone list
   * has no bulk choice, so each row keeps its own action.
   */
  lead?: { header: React.ReactNode; cell: (row: Row) => React.ReactNode };
  /** What heads the action column, such as a batch button. Desktop only, like `lead`. */
  actionHeader?: React.ReactNode;
  /**
   * The action column's width on desktop. Give it, or any column's `width`, and the table lays out
   * by those widths alone, so a row leaving or a different list never moves a column.
   */
  actionWidth?: string;
  /**
   * A compact phone row (Story 12 check 11): under the title, one quiet `line` in place of the label
   * and value lines, and an `end` (a badge, or a small button) at the right of the title. The whole
   * row then opens the title's link; what the row leaves out is on that page. Leave it out and a
   * phone row lists every column with its label.
   */
  phone?: {
    line?: (row: Row) => React.ReactNode;
    end?: (row: Row) => React.ReactNode;
    /** The row's action on a phone, in place of `rowAction` (null for none, when `end` holds it). */
    action?: ((row: Row) => React.ReactNode) | null;
  };
};

/** The tick column's width, when a list has one. */
const LEAD_WIDTH = "3rem";

/**
 * A table from `md` up. Below `md` each row is a stacked block: the main column is its title, the
 * others are label and value, the action comes last, left under the text. Nothing scrolls sideways
 * on a phone, and a phone list has no tick boxes or batch button.
 */
export function DataList<Row>({ caption, columns, rows, rowKey, renderCell, rowAction, actionLabel = "Actions", inCard = false, lead, actionHeader, actionWidth, phone }: Props<Row>) {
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
                <TableHeaderCell key={column.key} className={column.isWide ? "ph-wide-col" : undefined} style={column.width ? { width: column.width } : undefined}>{column.align === "end" ? <div className="text-right">{column.label}</div> : column.label}</TableHeaderCell>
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
                  <TableCell key={column.key} className={column.isWide ? "ph-wide-col" : undefined}>{column.align === "end" ? <div className="text-right tabular-nums">{renderCell(row, column.key)}</div> : renderCell(row, column.key)}</TableCell>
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
      <ul aria-label={caption} className="ph-stacked-list m-0 list-none p-0 md:hidden">
        <VStack gap={3}>
          {rows.map((row, index) => (
            <VStack as="li" key={rowKey(row)} gap={0}>
              {index > 0 ? <Divider /> : null}
              {phone ? (
                <div className={`ph-phone-row ${index > 0 ? "pt-3" : ""}`}>
                  <div className="ph-phone-row-top">
                    <Text as="div" weight="semibold" className="ph-phone-row-title">
                      {renderCell(row, main.key)}
                    </Text>
                    {phone.end ? <div className="ph-phone-row-end">{phone.end(row)}</div> : null}
                  </div>
                  {phone.line ? <div className="ph-phone-row-line">{phone.line(row)}</div> : null}
                  {(phone.action === undefined ? rowAction : phone.action) ? (
                    <div className="ph-row-action pt-2">{(phone.action ?? rowAction)?.(row)}</div>
                  ) : null}
                </div>
              ) : (
                <VStack gap={1} paddingBlockStart={index > 0 ? 3 : 0}>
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
                  {rowAction ? <div className="ph-row-action pt-1">{rowAction(row)}</div> : null}
                </VStack>
              )}
            </VStack>
          ))}
        </VStack>
      </ul>
    </>
  );
  return inCard ? <Card padding={3}>{list}</Card> : list;
}
