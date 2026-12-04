# Data Model: Assistant and release (Phase 5)

**Feature**: `specs/005-assistant` | **Date**: 2026-12-04

Phase 5 adds no table, no column, no index and no migration. It reads four tables and writes
none. The table definitions are in `specs/001-foundation/data-model.md`.

(sync) It adds no database function, trigger or view either, so 003's function lockdown needs
no new line. It opens no transaction.

## What phase 5 touches

| Table | Read | Written | By |
|---|---|---|---|
| `policy_documents` | Yes, for the first time | No | `listPolicyDocuments` |
| `holidays` | Yes | No | `listHolidaysOfYear` |
| `leave_types`, `leave_allocations`, `leave_requests` | Yes, through 003's `getLeaveOverview` | No | the balance tool |
| `employees` | Only by the guard, to know who is signed in | No | 001's session lookup; 002's `getEmployeeFacts` (id, manager and, since 003, status) |

Not touched: `departments`, `onboarding_tasks`, `activity_log`.

## `policy_documents`: what is read

| Column | Used as |
|---|---|
| `title` | The document's title, sent to the AI with its text |
| `body` | The policy, as plain text. Sent whole |
| `id`, `updated_at` | Not read |

- Every row is read, ordered by `title`. The sample data has one row, "Leave policy", five short
  paragraphs.
- No sentence of the policy is in code or in the AI's instructions. A change to a row changes the
  next answer (spec FR-056).
- No document at all: the tool returns an empty list, no source counts as read, and policy
  questions get the fixed "can't answer" reply.

## `holidays`: what is read

`holiday_date` and `name`, for the rows whose date is in the year the AI asked for, ordered by
date. The sample data has the holidays of 2026 and 2027, with 26 January (Republic Day) in both.

(sync) How the values are read: `holiday_date::text as date`, so the date is `YYYY-MM-DD` text
and not a `Date`, and `extract(year from holiday_date)::text = ${String(year)}` for the year, as
`listHolidays` in `lib/data/leave.ts` does. March 2027 has three: Id-ul-Fitr (10), Holi (23) and
Good Friday (26). 2030 has none.

## Balances: what reaches the AI

For each card `getLeaveOverview` returns (as built: `{ leaveTypeId, name, allocated, used,
pending, available }`), five values and nothing else:

| Field sent | From the card | Notes |
|---|---|---|
| `leave_type` | `name` | |
| `allocated` | `allocated` | null means no yearly limit |
| `used` | `used` | |
| `pending` | `pending` | |
| `available` | `available` | null when allocated is null. May be below zero |

The person's requests, which `getLeaveOverview` also returns, are dropped before anything is sent
(spec FR-011). No leave type id, employee id or name is sent.

## What is sent to the AI provider

For one question, and only for the life of that request:

| Sent | Not sent |
|---|---|
| The question, after cleaning (D4: hidden characters removed) | Who is asking: no name, email, id, role or department |
| Today's date | Any other person's data |
| The policy text, if the AI asks for it | Leave requests, reasons, comments |
| The holidays of a year or a month, or the facts about one date, if the AI asks | The directory, onboarding tasks, the activity log. (D4) The list of employees' names that the answer check reads is never sent |
| The asker's own balance numbers, if the AI asks | Any key, cookie or connection string |

## Read for the answer check, and not sent (D4)

When the AI's last message is an answer, the server reads the `full_name` of every row of
`employees` (`listEmployeeNames`, with the asker's `assistant.ask` grant). The names are
compared with the answer's text and then dropped. They are not sent to the AI, shown, stored or
logged. No other column is read.

## The evals' data (D4)

`npm run eval` reads no table. Its tools read fixed data in `evals/assistant/fixtures.ts`: the
seed's own policy text and holiday lists, and made-up cards for Sara, Arjun, Priya and Kabir
(`contracts/evals.md` §3). A report holds that data only.

## Never done

- Nothing is inserted, updated or deleted. `lib/assistant/` has no write handle and never calls
  `saveChange`, so it writes no `activity_log` row (spec FR-008, FR-018).
- Questions, answers and the count of questions are not stored in the database, a cookie, a file
  or a cache. The count lives in the server's memory and is lost on a restart.
- No balance is stored or worked out outside 003's rule.
- No salary or government ID number is read, sent or stored (spec FR-059).

## New setting

| Name | Where | Needed | What it is |
|---|---|---|---|
| `OPENAI_API_KEY` | `.env.local` on a laptop; Render's dashboard for the live site | No. Without it the assistant shows "isn't available" and everything else works | The owner's key for the OpenAI API. Secret. Read only by `getAssistantKey()` in `lib/config.ts`, and sent only to `api.openai.com`, in a request header, by `lib/assistant/client.ts` |

## Sample data

No new sample records. `npm run db:seed` is unchanged. What the checks rely on:

- One policy document, "Leave policy": granted on 1 January, no carry-over; 18 days annual, 10
  sick, 6 casual; unpaid has no yearly limit; ask before you take leave; your manager approves,
  HR if you have none, never yourself; weekends and public holidays are not counted; half days
  are allowed.
- 26 January is a holiday in 2026 and 2027.
- Sara, Arjun and Priya each have Annual, Sick, Casual and Unpaid cards. (sync) Those four words
  are the leave types' names as loaded, so they are what the AI is given as `leave_type`. Sara
  has one Pending Annual request in the sample data, so her Annual "pending" is not 0.

## One database

It serves the laptop and the live site (001 log, A5 and Y1). Phase 5 changes no schema and writes
no row, so building it can't affect the code already live. The release checklist does change
sample data on the live site (it applies, approves, adds, exits and marks tasks); the sample
company is loaded again afterwards with `npm run db:seed`, by the coordinator (T037, T041).
