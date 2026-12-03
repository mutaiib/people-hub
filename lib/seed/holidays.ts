export type Holiday = { holiday_date: string; name: string };

// TODO(T040): add the moveable Indian public holidays (Holi, Eid, Diwali and others) for 2026 and
// 2027 from an official list, with the source and the date checked. Do not write them from memory.
function fixedHolidays(year: number): Holiday[] {
  return [
    { holiday_date: `${year}-01-26`, name: "Republic Day" },
    { holiday_date: `${year}-08-15`, name: "Independence Day" },
    { holiday_date: `${year}-10-02`, name: "Gandhi Jayanti" },
    { holiday_date: `${year}-12-25`, name: "Christmas Day" },
  ];
}

export const HOLIDAYS_2026: Holiday[] = fixedHolidays(2026);
export const HOLIDAYS_2027: Holiday[] = fixedHolidays(2027);
