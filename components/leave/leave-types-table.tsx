import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Card } from "@astryxdesign/core/Card";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { LABELS } from "@/components/leave/text";
import { SETTINGS_TEXT } from "@/components/leave/settings-text";
import { formatNumber } from "@/components/ui/format";

type Row = { id: string; name: string; daysPerYear: number | null; isPaid: boolean; isActive: boolean };

/** The "Leave types" part of Leave settings. */
export function LeaveTypesTable({ types }: { types: Row[] }) {
  const { typeColumns: columns } = SETTINGS_TEXT;

  return (
    <VStack gap={3}>
      <Heading level={2}>{SETTINGS_TEXT.typesHeading}</Heading>
      <HStack gap={3} wrap="wrap">
        <Button label={SETTINGS_TEXT.addTypeButton} href="/leave-settings/types/new" />
        <Button label={SETTINGS_TEXT.setDaysButton} href="/leave-settings/allocations" />
      </HStack>
      {types.length === 0 ? (
        <Text as="p">{SETTINGS_TEXT.noTypes}</Text>
      ) : (
        <Card padding={2}>
<Table hasHover>
          <VisuallyHidden as="caption">{SETTINGS_TEXT.typesCaption}</VisuallyHidden>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>{columns.name}</TableHeaderCell>
              <TableHeaderCell>{columns.daysPerYear}</TableHeaderCell>
              <TableHeaderCell>{columns.paid}</TableHeaderCell>
              <TableHeaderCell>{columns.status}</TableHeaderCell>
              <TableHeaderCell>
                <VisuallyHidden>{LABELS.actions}</VisuallyHidden>
              </TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {types.map((type) => (
              <TableRow key={type.id}>
                <TableCell>{type.name}</TableCell>
                <TableCell>{type.daysPerYear === null ? LABELS.noLimit : formatNumber(type.daysPerYear)}</TableCell>
                <TableCell>{type.isPaid ? LABELS.paid : LABELS.unpaid}</TableCell>
                <TableCell>{type.isActive ? LABELS.active : LABELS.off}</TableCell>
                <TableCell>
                  <Link
                    href={`/leave-settings/types/${type.id}/edit`}
                    label={SETTINGS_TEXT.editLabel(type.name)}
                    hasUnderline
                  >
                    {SETTINGS_TEXT.edit}
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
</Card>
      )}
      <Text as="p" type="supporting">
        {SETTINGS_TEXT.typesNote}
      </Text>
    </VStack>
  );
}
