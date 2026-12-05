# Contract: Days given, the balance breakdown and one person's days

**Feature**: `specs/006-ui-polish` · Story 9 checks 4–6 · PRD LV-1 and LV-7 (red lines, 5 Dec 2026)
· Tasks T056–T059

## 1. Days given for one leave type and one year

The rule is `daysGiven` in `lib/domain/leave-balance.ts`. It is pure. First match wins:

1. **Set by HR.** The person has an allocation row for that type and year **with a reason**: its
   days, whatever the join date. Why: `set_by_hr`.
2. **Yearly days.** Otherwise the yearly days are the row's days (a row with no reason comes from
   "Set days for everyone" or the sample data), or else the type's days per year. Empty means no
   limit: no limit, no formula. Why: `company_default`.
3. **Joined this year.** If the person joined in that same year after January, and the yearly days
   are a number:

   `days = round down to 0.5 ( yearly days × months left ÷ 12 )`, where
   `months left = 13 − join month` (the join month counts).

   Why: `joined_this_year`. A January joiner keeps the full yearly days (company default). Any other
   year (before or after the join year) gets the full yearly days.

The sum is done in tenths of a day, so no rounding error can drop half a day.

### Worked examples (yearly days: Annual 18, Sick 10, Casual 6, Unpaid no limit)

| Join date | Year shown | Type | Row | Days | Why |
|---|---|---|---|---|---|
| 2026-07-15 | 2026 | Annual | none | 18 × 6 ÷ 12 = 9 → **9** | joined this year |
| 2026-08-03 | 2026 | Sick | none | 10 × 5 ÷ 12 = 4.17 → **4** | joined this year |
| 2026-06-01 | 2026 | Casual | none | 6 × 7 ÷ 12 = 3.5 → **3.5** | joined this year |
| 2026-12-05 | 2026 | Annual | none | 18 × 1 ÷ 12 = 1.5 → **1.5** | joined this year |
| 2026-12-05 | 2026 | Sick | none | 10 × 1 ÷ 12 = 0.83 → **0.5** | joined this year |
| 2026-07-15 | 2026 | Annual | 20, no reason | 20 × 6 ÷ 12 = **10** | joined this year |
| 2026-07-15 | 2026 | Annual | 12, reason "Agreed at hire" | **12** | set by HR |
| 2026-07-15 | 2027 | Annual | none | **18** | company default |
| 2026-01-10 | 2026 | Annual | none | **18** | company default |
| 2025-03-01 | 2026 | Annual | 18, no reason | **18** | company default |
| 2026-07-15 | 2026 | Unpaid | none | **no limit** | company default |

## 2. The breakdown on a card (LV-1)

Each card from `buildCards` carries, besides allocated, used, pending and available:

- `given`: `days`, `why`, `yearlyDays`, `monthsLeft` (joined this year only) and `reason` (set by HR
  only).
- `requests`: each approved or pending request of that type that starts in that year, oldest
  first, with its status and its working days.

Every place that works out a balance uses the same rule: the cards (My leave, Home, a person's
leave, the apply form), the apply and approve balance checks, the approval list's "available", and
the assistant's balance tool (it reads the cards).

## 3. One person's days (LV-7)

- Action `allocation.set_person`, target the person. Allowed for an HR Admin only, and never on
  their own record (as nobody approves their own leave).
- Form on `/people/[id]/leave`: leave type, year (this year or next), days (0 to 366, halves
  allowed), reason (required, up to 500 characters).
- Refused for an Exited person or a leave type that does not exist.
- One transaction: the leave lock, the upsert of the row (days and reason), and one activity_log row
  `leave_allocation.set_person`, entity `leave_allocation`, id `<type id>:<year>:<person id>`,
  before and after: person, leave type, year, days, reason. Nothing changes and nothing is logged
  when the days and the reason are the same as now.
- "Set days for everyone" still replaces every current person's row, and clears its reason (the
  number is then the company's again).

## 4. Database

One migration adds `leave_allocations.reason text` (null, or 1–500 characters). Null means the row
is the company's number for that year; a reason means HR set it for this person.
