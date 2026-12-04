VERDICT: PASS

# Batch 08: reviewer report (002-people)

Scope: the B8 catch-up (T051, T061) and the run-time check for finding m2. As asked, I reviewed only
the four changed component files and the new test:

- `components/people/exit-confirm.tsx`
- `components/people/text.ts`
- `components/people/text.test.ts`
- `components/people/employee-form.tsx`
- the new `components/people/exit-confirm.test.ts`

Out of scope: T063, and the planner's B9 work under `specs/002-people`. I did not open `.delivery/`
or any `.env*.local` file. In `specs/002-people/delivery/` I read only the builder report. I changed
no code or spec.

Reviewer: Opus 5.5. None of these tasks is `[Rule]`.

## 1. Checks I ran

| Check | Result |
|---|---|
| `npm test` | pass: `tsc` clean, 28 files, 962 tests |
| `npm run lint` | pass |
| Test-first | I copied the repo to the scratchpad and put back the HEAD versions of `exit-confirm.tsx` and `text.ts`. Then I ran `components/`. 3 failed and 11 passed, all for the right reason: the code under test was missing. Both refusal cases failed on `not to contain '<a '`, because the old second link was there. `formatDate("0050-01-01")` gave "1 January 50". The "before any refusal" test passed on the old code, as it should: it guards against a regression and is not a new rule. None failed from a typo, an import or a mock. |

## 2. Each change against the task text

- **T051, B8** (`tasks.md:189`; `contracts/routes.md` lines 203-207).
  - In `exit-confirm.tsx:27-33`, after `exit_has_reports` or `already_exited`, the component shows
    only `<ErrorSummary>`: no confirmation text, no button and no link.
  - The page's own link at the top (`exit/page.tsx:53-55`) is now the only "Back to <first name>'s
    profile". That meets "shown once, never a second time under the message".
  - `Link`, `COMMON_TEXT` and `first` are still used by the normal branch (Cancel, and the
    explanation), so no import is left unused.
  - My batch 07 finding m1 is closed.
- **T061, B8, `formatDate`** (`text.ts:24-32`). It now calls `isCalendarDate` from
  `lib/domain/dates.ts`, with no second copy of the check.
  - For every real date it gives the same output as before. The profile passes only database
    dates, so nothing shown there changes.
  - The one difference is years 0000 to 0099. `Date.UTC` maps those to 1900 and later, so
    `isCalendarDate` refuses them, and `formatDate` now gives the text back as typed. This only
    affects text that a crafted post sends back.
  - It follows `research.md` section 7 (B8): components may import pure functions from
    `lib/domain/`.
  - `dates.ts` has no imports at all. `employee-input.ts` imports only `dates.ts` and a type from
    `lib/types`. No database, clock, network or `server-only` import reaches client code.
- **T061, B8, `NO_MANAGER`** (`employee-form.tsx:16,131`). The "No manager" option now uses the
  one exported value (`lib/domain/employee-input.ts:72`, `"none"`). The value is the same, so
  behaviour does not change. My batch 07 finding m3 is closed.
- **No behaviour beyond `contracts/routes.md`.** No screen text changed. The only visible change
  is the removed second link, which the contract now requires.

## 3. Findings

**n1, T051 test, minor (scope).** `components/people/exit-confirm.test.ts` is a new file.
- *Rule:* `plan.md`, `research.md` and `tasks.md` do not name it. `_common.md` says "No new …
  file … that the plan and contracts don't name", and "no … extra tests outside the batch".
- *Why it is only minor:* the test is small and correct. It adds no dependency (`react-dom/server`
  ships with React), and the brief asked me to review it.
- *Fix:* the planner names it in T051's B8 text, perhaps in the B9 edit that is in progress now,
  or rules that it goes.

**n2, T051 test, minor (coverage).** `components/people/exit-confirm.test.ts:23-32`.
- *Problem:* the refusal test asserts no `<a ` and no `<button`. It does not assert that the
  confirmation text is gone.
- *Rule:* `routes.md` line 205 (B7) says "no confirmation text".
- *Fix:* add `expect(html).not.toContain("will no longer be able to sign in")`.
- *Today:* the code is right, so the test passes either way.

## 4. m2 (batch 07), run-time states: partly closed

The builder made no code change. I did not re-run these checks myself.

| What | Result | Rule |
|---|---|---|
| Directory and profile loading screens | seen | – |
| Unknown ids (8 addresses) | all show "Page not found" | – |
| Errors while moving inside the app | the directory and profile show their own "We can't load …" text; the four form pages show "Something went wrong" on load and on submit | matches `routes.md` lines 28-32 (B5) |
| Loading screens of add, edit, exit and contact, and the search submit | **not seen** | – |

**Remaining gap.** The unseen loading screens stay a known gap for the owner before T064.
`contracts/routes.md` names no skeleton of their own for these pages (batch 07 parking lot).

**Builder question 1 is for the planner.**
- *What happens:* a full page load while the database is down shows the app-wide "Something went
  wrong", with no menu, even on `/people` and a profile. The layout's read of the signed-in person
  fails before the page does.
- *What the contract says:* `routes.md` lines 31-32 say only `/people` and `/people/[id]` show the
  "We can't load …" texts. It does not say what a full load shows.
- *Ask:* a ruling, or one line in the contract.

## 5. Not reviewed, as told

- T063 and its start condition.
- The hung query (builder section 4).
- The B9 work (T069 `query_timeout`, the T063/T065 rewording).

The builder's section 4 adds two more sightings of the hung query, one of them on a production
build with nothing in the connection path. The planner has this for B9.
