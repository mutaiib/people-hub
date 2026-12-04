// Gazetted holidays for Central Government offices in Delhi / New Delhi (Annexure-I of each order),
// from the Department of Personnel and Training, Ministry of Personnel, Public Grievances and
// Pensions, Government of India. Checked on 2026-12-04.
//
// 2026: O.M. F.No.12/2/2023-JCA dated 3 July 2025
//   https://documents.doptcirculars.nic.in/D2/D02est/Holidays%20to%20be%20observed%20in%20Central%20Government%20Offices%20during%20the%20year%2020265vgBs.pdf
// 2026 change: O.M. F.No.12/3/2023-JCA dated 22 May 2026 moves Id-ul-Zuha from 27 to 28 May
//   https://documents.doptcirculars.nic.in/D2/D02est/Change%20in%20the%20date%20of%20holiday%20of%20Id-ul-Zuhamg709.PDF
// 2027: O.M. F.No.12/2/2023-JCA dated 16 July 2026
//   https://dopt.gov.in/static/uploads/2026/08/2ffd159748162a48c025f7e6ca5807d5.pdf
//
// The dates of Id-ul-Fitr, Id-ul-Zuha, Muharram and Id-e-Milad can change with the sighting of the
// moon. In 2027, Independence Day and Id-e-Milad fall on the same day, so they share one entry.

export type Holiday = { holiday_date: string; name: string };

export const HOLIDAYS_2026: Holiday[] = [
  { holiday_date: "2026-01-26", name: "Republic Day" },
  { holiday_date: "2026-03-04", name: "Holi" },
  { holiday_date: "2026-03-21", name: "Id-ul-Fitr" },
  { holiday_date: "2026-03-26", name: "Ram Navami" },
  { holiday_date: "2026-03-31", name: "Mahavir Jayanti" },
  { holiday_date: "2026-04-03", name: "Good Friday" },
  { holiday_date: "2026-05-01", name: "Buddha Purnima" },
  { holiday_date: "2026-05-28", name: "Id-ul-Zuha (Bakrid)" },
  { holiday_date: "2026-06-26", name: "Muharram" },
  { holiday_date: "2026-08-15", name: "Independence Day" },
  { holiday_date: "2026-08-26", name: "Milad-un-Nabi (Id-e-Milad)" },
  { holiday_date: "2026-09-04", name: "Janmashtami" },
  { holiday_date: "2026-10-02", name: "Gandhi Jayanti" },
  { holiday_date: "2026-10-20", name: "Dussehra" },
  { holiday_date: "2026-11-08", name: "Diwali (Deepavali)" },
  { holiday_date: "2026-11-24", name: "Guru Nanak's Birthday" },
  { holiday_date: "2026-12-25", name: "Christmas Day" },
];

export const HOLIDAYS_2027: Holiday[] = [
  { holiday_date: "2027-01-26", name: "Republic Day" },
  { holiday_date: "2027-03-10", name: "Id-ul-Fitr" },
  { holiday_date: "2027-03-23", name: "Holi" },
  { holiday_date: "2027-03-26", name: "Good Friday" },
  { holiday_date: "2027-04-15", name: "Ram Navami" },
  { holiday_date: "2027-04-19", name: "Mahavir Jayanti" },
  { holiday_date: "2027-05-17", name: "Id-ul-Zuha (Bakrid)" },
  { holiday_date: "2027-05-20", name: "Buddha Purnima" },
  { holiday_date: "2027-06-16", name: "Muharram" },
  { holiday_date: "2027-08-15", name: "Independence Day and Milad-un-Nabi (Id-e-Milad)" },
  { holiday_date: "2027-08-25", name: "Janmashtami" },
  { holiday_date: "2027-10-02", name: "Gandhi Jayanti" },
  { holiday_date: "2027-10-09", name: "Dussehra" },
  { holiday_date: "2027-10-29", name: "Diwali (Deepavali)" },
  { holiday_date: "2027-11-14", name: "Guru Nanak's Birthday" },
  { holiday_date: "2027-12-25", name: "Christmas Day" },
];
