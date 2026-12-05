import { ActionDialog } from "@/components/ui/action-dialog";
import { addHolidayAction, editHolidayAction, removeHolidayAction } from "@/app/(app)/leave-settings/actions";
import { HolidayForm } from "@/components/leave/holiday-form";
import { KeepScroll } from "@/components/leave/keep-scroll";
import { RemoveHolidayForm } from "@/components/leave/remove-holiday-form";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HOLIDAY_FORM_TEXT, REMOVE_HOLIDAY_TEXT, SETTINGS_TEXT } from "@/components/leave/settings-text";
import { DataList } from "@/components/ui/data-list";
import { formatDateWithWeekday } from "@/components/ui/format";

type Holiday = { id: string; holidayDate: string; name: string };

type Props = {
  /** Every holiday of this year and next, soonest first. */
  holidays: Holiday[];
  thisYear: number;
  today: string;
};

function isWeekend(isoDate: string): boolean {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

/**
 * The holidays as one list grouped by year: a heading, then that year's holidays (006 Story 11 check
 * 38). A past holiday and one on a weekend carry a word. Add, Edit and Remove open dialogs.
 */
export function HolidaysTable({ holidays, thisYear, today }: Props) {
  const years = [...new Set(holidays.map((h) => Number(h.holidayDate.slice(0, 4))))];

  return (
    <VStack gap={6}>
      <KeepScroll />
      <HStack hAlign="end">
        <ActionDialog title={HOLIDAY_FORM_TEXT.addTitle} trigger={{ label: SETTINGS_TEXT.addHolidayButton, variant: "primary" }}>
          <HolidayForm mode="add" action={addHolidayAction} thisYear={thisYear} />
        </ActionDialog>
      </HStack>
      {years.length === 0 ? (
        <Text as="p" type="supporting">
          {SETTINGS_TEXT.noHolidays}
        </Text>
      ) : null}
      {years.map((year) => {
        const ofYear = holidays.filter((h) => h.holidayDate.startsWith(`${year}-`));
        const coming = ofYear.filter((h) => h.holidayDate >= today);
        const past = ofYear.filter((h) => h.holidayDate < today);
        return (
          <VStack gap={3} key={year}>
            <Heading level={2}>{year}</Heading>
            {coming.length > 0 ? <HolidayList year={year} rows={coming} thisYear={thisYear} today={today} /> : null}
            {coming.length === 0 && past.length > 0 ? (
              <Text as="p" type="supporting">
                {SETTINGS_TEXT.noComingHolidays(year)}
              </Text>
            ) : null}
            {past.length > 0 ? (
              <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">{SETTINGS_TEXT.pastHolidays(past.length)}</Text>}>
                <VStack gap={3} paddingBlockStart={3}>
                  <HolidayList year={year} rows={past} thisYear={thisYear} today={today} />
                </VStack>
              </Collapsible>
            ) : null}
          </VStack>
        );
      })}
    </VStack>
  );
}

/** One table of holidays: date, name with its words, and Edit and Remove. */
function HolidayList({ year, rows, thisYear, today }: { year: number; rows: Holiday[]; thisYear: number; today: string }) {
  const { holidayColumns: columns } = SETTINGS_TEXT;
  const renderName = (holiday: Holiday) => {
    const words = [holiday.holidayDate < today ? SETTINGS_TEXT.past : null, isWeekend(holiday.holidayDate) ? SETTINGS_TEXT.weekend : null].filter(
      (word): word is string => word !== null,
    );
    return (
      <>
        {holiday.name}
        {words.length > 0 ? <Text type="supporting">{` · ${words.join(" · ")}`}</Text> : null}
      </>
    );
  };
  const actions = (holiday: Holiday) => (
    <HStack gap={2}>
      <ActionDialog title={HOLIDAY_FORM_TEXT.editTitle(holiday.name)} trigger={{ label: SETTINGS_TEXT.edit, variant: "ghost", size: "sm", accessibleName: SETTINGS_TEXT.editNamed(holiday.name) }}>
        <HolidayForm
          mode="edit"
          action={editHolidayAction.bind(null, holiday.id)}
          initial={{ holidayDate: holiday.holidayDate, name: holiday.name }}
          thisYear={thisYear}
        />
      </ActionDialog>
      <ActionDialog title={REMOVE_HOLIDAY_TEXT.title(holiday.name)} trigger={{ label: SETTINGS_TEXT.remove, variant: "ghost", size: "sm", accessibleName: SETTINGS_TEXT.removeNamed(holiday.name) }}>
        <RemoveHolidayForm action={removeHolidayAction.bind(null, holiday.id)} holidayDate={holiday.holidayDate} />
      </ActionDialog>
    </HStack>
  );
  return (
    <DataList
      inCard
      caption={SETTINGS_TEXT.holidaysCaption(year)}
      columns={[
        // Fixed widths, so this year's table and the next line up column for column.
        { key: "date", label: columns.date, isMain: true, width: "14rem" },
        { key: "name", label: columns.name },
      ]}
      actionWidth="10rem"
      rows={rows}
      rowKey={(holiday) => holiday.id}
      renderCell={(holiday, key) => (key === "date" ? formatDateWithWeekday(holiday.holidayDate) : renderName(holiday))}
      rowAction={actions}
      // On a phone: the date with Edit and Remove at its right, then the name (Story 12 check 11).
      phone={{ line: (holiday) => renderName(holiday), end: actions, action: null }}
    />
  );
}
