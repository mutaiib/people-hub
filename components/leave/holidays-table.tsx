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
import { formatDateWithWeekday } from "@/components/ui/format";
import { YearSwitch } from "@/components/leave/year-switch";

type Props = {
  holidays: { id: string; holidayDate: string; name: string }[];
  year: number;
  thisYear: number;
  nextYear: number;
};

/** The "Holidays in <year>" part of Leave settings. */
export function HolidaysTable({ holidays, year, thisYear, nextYear }: Props) {
  const { holidayColumns: columns } = SETTINGS_TEXT;

  return (
    <VStack gap={3}>
      <Heading level={2}>{SETTINGS_TEXT.holidaysHeading(year)}</Heading>
      <YearSwitch basePath="/leave-settings" year={year} thisYear={thisYear} nextYear={nextYear} />
      <HStack>
        <Button label={SETTINGS_TEXT.addHolidayButton} href="/leave-settings/holidays/new" />
      </HStack>
      {holidays.length === 0 ? (
        <Text as="p">{SETTINGS_TEXT.noHolidays(year)}</Text>
      ) : (
        <Card padding={2}>
<Table hasHover>
          <VisuallyHidden as="caption">{SETTINGS_TEXT.holidaysCaption(year)}</VisuallyHidden>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>{columns.date}</TableHeaderCell>
              <TableHeaderCell>{columns.name}</TableHeaderCell>
              <TableHeaderCell>
                <VisuallyHidden>{LABELS.actions}</VisuallyHidden>
              </TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {holidays.map((holiday) => (
              <TableRow key={holiday.id}>
                <TableCell>{formatDateWithWeekday(holiday.holidayDate)}</TableCell>
                <TableCell>{holiday.name}</TableCell>
                <TableCell>
                  <HStack gap={3} wrap="wrap">
                    <Link
                      href={`/leave-settings/holidays/${holiday.id}/edit`}
                      label={SETTINGS_TEXT.editLabel(holiday.name)}
                      hasUnderline
                    >
                      {SETTINGS_TEXT.edit}
                    </Link>
                    <Link
                      href={`/leave-settings/holidays/${holiday.id}/remove`}
                      label={SETTINGS_TEXT.removeLabel(holiday.name)}
                      hasUnderline
                    >
                      {SETTINGS_TEXT.remove}
                    </Link>
                  </HStack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
</Card>
      )}
    </VStack>
  );
}
