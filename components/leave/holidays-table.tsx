import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { SETTINGS_TEXT } from "@/components/leave/settings-text";
import { DataList } from "@/components/ui/data-list";
import { formatDateWithWeekday } from "@/components/ui/format";
import { TextLink } from "@/components/ui/link";
import { Switch } from "@/components/ui/switch";
import { EmptyList } from "@/components/ui/states";

type Props = {
  holidays: { id: string; holidayDate: string; name: string }[];
  year: number;
  thisYear: number;
  nextYear: number;
  today: string;
};

function isWeekend(isoDate: string): boolean {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

/** The holidays of one year. A past holiday and one on a weekend carry a word. */
export function HolidaysTable({ holidays, year, thisYear, nextYear, today }: Props) {
  const { holidayColumns: columns } = SETTINGS_TEXT;

  return (
    <VStack gap={3}>
      <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
        <Switch
          label={SETTINGS_TEXT.holidaysHeading(year)}
          param="year"
          defaultValue={String(thisYear)}
          value={String(year)}
          choices={[
            { value: String(thisYear), label: String(thisYear) },
            { value: String(nextYear), label: String(nextYear) },
          ]}
        />
        <Button label={SETTINGS_TEXT.addHolidayButton} href="/leave-settings/holidays/new" variant="primary" />
      </HStack>
      {holidays.length === 0 ? (
        <EmptyList title={SETTINGS_TEXT.noHolidays(year)} icon="calendar" />
      ) : (
        <DataList
          inCard
          caption={SETTINGS_TEXT.holidaysCaption(year)}
          columns={[
            { key: "date", label: columns.date, isMain: true },
            { key: "name", label: columns.name },
            { key: "note", label: columns.note },
          ]}
          rows={holidays}
          rowKey={(holiday) => holiday.id}
          renderCell={(holiday, key) => {
            if (key === "date") return formatDateWithWeekday(holiday.holidayDate);
            if (key === "name") return holiday.name;
            const words = [holiday.holidayDate < today ? SETTINGS_TEXT.past : null, isWeekend(holiday.holidayDate) ? SETTINGS_TEXT.weekend : null].filter(
              (word): word is string => word !== null,
            );
            return <Text type="supporting">{words.length === 0 ? "–" : words.join(" · ")}</Text>;
          }}
          rowAction={(holiday) => (
            <HStack gap={4}>
              <TextLink href={`/leave-settings/holidays/${holiday.id}/edit`} label={SETTINGS_TEXT.editLabel(holiday.name)}>
                {SETTINGS_TEXT.edit}
              </TextLink>
              <TextLink href={`/leave-settings/holidays/${holiday.id}/remove`} label={SETTINGS_TEXT.removeLabel(holiday.name)}>
                {SETTINGS_TEXT.remove}
              </TextLink>
            </HStack>
          )}
        />
      )}
    </VStack>
  );
}
