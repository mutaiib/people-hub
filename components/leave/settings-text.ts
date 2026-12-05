// The words of the Leave settings screens: types, holidays and "Set days for everyone".
// Moved from components/leave/text.ts (006, T091) with no word changed.

import { LABELS } from "@/components/leave/text";
import { COMMON_TEXT } from "@/components/people/text";
import { formatDateWithWeekday } from "@/components/ui/format";

/** /leave-settings */
export const SETTINGS_TEXT = {
  title: "Leave settings",
  undo: "Undo",
  typesHeading: "Leave types",
  allocationsTab: "Allocations",
  holidaysTab: "Holidays",
  past: "Past",
  weekend: "Weekend",
  addTypeButton: "Add leave type",
  typeColumns: { name: "Name", daysPerYear: "Days per year", paid: "Paid", status: "Status" },
  edit: "Edit",
  /** What a screen reader hears for a holiday's Edit and Remove (Story 12 check 29). */
  editNamed: (name: string) => `Edit ${name}`,
  removeNamed: (name: string) => `Remove ${name}`,
  editLabel: (name: string) => `Edit ${name}`,
  /** A leave type's yearly days on a phone row: "18 days a year". */
  daysPerYearLine: (days: string) => `${days} ${days === "1" ? "day" : "days"} a year`,
  typesCaption: "Leave types",
  noTypes: "There are no leave types yet.",
  typesNote: "Days per year is what a person gets when they have no days set for that year. Someone who joins during the year gets it for the months left, rounded down to a half day.",
  addHolidayButton: "Add holiday",
  holidayColumns: { date: "Date", name: "Name" },
  remove: "Remove",
  holidaysCaption: (year: number) => `Holidays in ${year}`,
  noHolidays: "There are no holidays yet.",
  noComingHolidays: (year: number) => `No holidays left in ${year}.`,
  pastHolidays: (n: number) => `Past holidays (${n})`,
  loadError: "We can't load the leave settings.",
};

export const SETTINGS_NOTICES = {
  type_added: "Leave type added.",
  type_saved: "Changes saved.",
  days_set: "Days set for everyone.",
  holiday_added: "Holiday added.",
  holiday_saved: "Changes saved.",
  holiday_removed: "Holiday removed.",
  // Undo after removing a holiday (006 spec R-2).
  holiday_restored: "Holiday put back.",
  holiday_restore_refused: "We couldn't put the holiday back. It may have been added again already. Check the list.",
};

/** /leave-settings/types/new and /leave-settings/types/[id]/edit */
export const TYPE_FORM_TEXT = {
  back: "Back to Leave settings",
  addTitle: "Add leave type",
  editTitle: (name: string) => `Edit ${name}`,
  name: "Name",
  daysPerYear: "Days per year (optional)",
  /** The field's name in the line of problems under the buttons. */
  daysPerYearName: "Days per year",
  daysPerYearHelp: "Leave this empty for no limit. Half days are allowed, like 7.5.",
  paidLegend: "Paid or unpaid",
  paid: LABELS.paid,
  unpaid: LABELS.unpaid,
  active: "Active",
  activeHelp: "People can choose only active leave types. Switching a type off changes no request already made.",
  editNote: 'Changing days per year changes the balance of everyone who has no days set for the year. To change everyone, use "Set days for everyone".',
  addSubmit: "Add leave type",
  editSubmit: COMMON_TEXT.saveChanges,
  cancel: COMMON_TEXT.cancel,
};

/** The Allocations tab of Leave settings: set days for everyone (006 check 35). */
export const ALLOCATION_TEXT = {
  back: "Back to Leave settings",
  title: "Set days for everyone",
  intro: "This gives every current employee the same number of days of one leave type for one year. It replaces what they have now. It changes no request.",
  leaveType: "Leave type",
  chooseType: "Choose a leave type",
  year: "Year",
  days: "Days",
  daysHelp: "Half days are allowed, like 7.5.",
  note: "Someone who joined this year gets these days for the months left. People added later get the leave type's days per year. Change that too if it should match.",
  submit: "Set days",
  cancel: COMMON_TEXT.cancel,
};

/** The add and edit holiday dialogs */
export const HOLIDAY_FORM_TEXT = {
  addTitle: "Add holiday",
  editTitle: (name: string) => `Edit ${name}`,
  date: "Date",
  name: "Name",
  editNote: "Leave requests across this date are counted again with the new list.",
  addSubmit: "Add holiday",
  editSubmit: COMMON_TEXT.saveChanges,
  cancel: COMMON_TEXT.cancel,
};

/** The remove holiday dialog */
export const REMOVE_HOLIDAY_TEXT = {
  title: (name: string) => `Remove ${name}?`,
  text: (isoDate: string) =>
    `${formatDateWithWeekday(isoDate)} will count as a working day again. Leave requests across it will use one more day.`,
  submit: "Remove holiday",
  cancel: "Keep holiday",
};
