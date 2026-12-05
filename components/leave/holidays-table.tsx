import { ActionDialog } from "@/components/ui/action-dialog";
import { addHolidayAction, editHolidayAction, removeHolidayAction } from "@/app/(app)/leave-settings/actions";
import { HolidayForm } from "@/components/leave/holiday-form";
import { RemoveHolidayForm } from "@/components/leave/remove-holiday-form";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HOLIDAY_FORM_TEXT, REMOVE_HOLIDAY_TEXT, SETTINGS_TEXT } from "@/components/leave/settings-text";
import { DataList } from "@/components/ui/data-list";
import { formatDateWithWeekday } from "@/components/ui/format";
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
        <ActionDialog title={HOLIDAY_FORM_TEXT.addTitle} trigger={{ label: SETTINGS_TEXT.addHolidayButton, variant: "primary" }}>
          <HolidayForm mode="add" action={addHolidayAction} thisYear={thisYear} />
        </ActionDialog>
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
            <HStack gap={2}>
              <ActionDialog title={HOLIDAY_FORM_TEXT.editTitle(holiday.name)} trigger={{ label: SETTINGS_TEXT.edit, variant: "ghost", size: "sm" }}>
                <HolidayForm
                  mode="edit"
                  action={editHolidayAction.bind(null, holiday.id)}
                  initial={{ holidayDate: holiday.holidayDate, name: holiday.name }}
                  thisYear={thisYear}
                />
              </ActionDialog>
              <ActionDialog title={REMOVE_HOLIDAY_TEXT.title(holiday.name)} trigger={{ label: SETTINGS_TEXT.remove, variant: "ghost", size: "sm" }}>
                <RemoveHolidayForm action={removeHolidayAction.bind(null, holiday.id)} holidayDate={holiday.holidayDate} />
              </ActionDialog>
            </HStack>
          )}
        />
      )}
    </VStack>
  );
}
