# 003 batch 08: builder report (T056, T057, T058)

Date: 2026-12-04. Branch: `feature/003-leave`. Builder on Sonnet. Nothing committed.

## 1. Tasks done

| Task | Result |
|---|---|
| T001, T002b, T030 | Ticked first, on the evidence in `delivery/t002b-t030-builder.md`. No work redone |
| T056 | Done. Leave addresses added to `scripts/measure.ts`. Local run: every load under 2 s |
| T057 | Done. No text changed. Four optional wordings are parked in section 4 |
| T058 | Done. Two UI fixes made. No HIGH finding |

No task in this batch is `[Rule]`, so no Opus subagent was used. No `[Rule]` file was changed.

### T056: speed (local, reported, not judged; SC-011 is judged in T064)

`npm run build`, then `next start -p 3100` (port 3000 held a dev server that was already running),
then `npm run measure -- --url http://localhost:3100`. 18 rows, 6 users, 5 loads each.

| Address | Median | Slowest |
|---|---|---|
| `/my-leave` | 911 ms | 1304 ms |
| `/my-leave?year=2027` | 916 ms | 1121 ms |
| `/my-leave/apply` | 618 ms | 732 ms |
| `/approvals` | 403 ms | 1851 ms |
| `/leave-settings` | 302 ms | 517 ms |
| `/people/<Sara's id>/leave` (Priya, Arjun) | 1329 ms | 1335 ms |
| Slowest other row, `/people/<own id>` | 1232 ms | 1343 ms |
| `/sign-in` (first load of the run) | 107 ms | 1813 ms |

Script verdict: `PASS: every load took less than 2 seconds.` The medians of `/approvals` and
`/leave-settings` mix real pages with the quick "no access" page, because all six users load them.

A second pass fetched each leave address once per user who gets it. Every allowed user got the
page's own heading. Others got "You don't have access to this" (Sara and Kabir on `/approvals`;
everyone but Priya on `/leave-settings`). No page showed an error screen.

### T057: plain language

- All 209 strings in `components/leave/text.ts` were produced with the contract's placeholders and
  searched for in the route contracts. They match; the only misses were filled-in examples.
- Longest sentence: 22 words ("Days per year is what a person gets …"). Limit used: 25.
- No jargon from the skill's list. No audience product names or sales terms in `components/` or `app/`.
- No change made. See section 4, Q2.

### T058: UI review (`better-interface`)

**Scope**: the 14 leave pages (My leave this and next year, apply, cancel, Approvals, reject, a
person's leave, Leave settings and its six forms). Next.js, Astryx components. Read: `AGENTS.md`,
`contracts/routes.md`.

| Domain | Evidence | Result |
|---|---|---|
| Accessibility | axe (WCAG 2.0 to 2.2 AA) on all 14 pages and the error states; tab order; focus ring; field errors | 1 MEDIUM fixed in part, 2 LOW left |
| Layout | 1280 px and 320 px screenshots | 1 LOW fixed, 1 LOW left |
| Writing | Source and screens | 1 MEDIUM parked (needs a spec change) |
| Typography | Screenshots at both widths | The LOW date wrapping above |
| Colors | axe contrast, default and dark colour-scheme setting | Clear |
| UI polish | Screenshots | Clear |

**Findings**

| Severity | Where | Finding | Done |
|---|---|---|---|
| MEDIUM | `my-leave/page.tsx`, `approvals/page.tsx`, `leave-settings/page.tsx` | Success notices had no live region, so they were not announced | Fixed: a hidden `role="status"` region that is always on the page. On Approvals the same region received "Request approved." after an approval. When the notice arrives with a new page (cancel, reject, settings saves), a screen reader may still not announce it |
| MEDIUM | `components/leave/apply-form.tsx` (`previewCount`) | With the end date before the start date, the count reads "These dates have no working days. Choose other dates." | Not changed: the contract shows the count once both dates are real. Q1 |
| LOW | `components/leave/approvals-table.tsx` | "Reject" sat higher than "Approve" | Fixed: both are on one centred line; a refusal shows under both |
| LOW | Approvals and request tables at 320 px | Dates wrap to about one word per line. The table scrolls in its own box, with a faded edge | Left: keeping the whole range on one line would be wider than the screen |
| LOW | Approvals after "Approve" | The row goes and keyboard focus returns to the top of the page | Left. Q4 |
| LOW | Request table | Every row's link reads "Cancel request" (passes AA inside a table row) | Left: the contract gives no screen reader label. Q4 |

**T058's list**

| Item | Result |
|---|---|
| Loading | Skeletons seen for My leave, Approvals and Leave settings. A person's leave: code only |
| Empty | Seen: "Meera has no leave requests yet.", "Kabir has no leave requests yet.", "No requests are waiting for you." Other empty texts: code only |
| Errors on forms | Apply (empty, overlap), reject (empty), add type, set days, add holiday: focus moves to the summary, which is an alert; each bad field is `aria-invalid` and described by its message. Typed values stayed after the overlap refusal |
| Refusals | Late approve shows "This request is no longer pending." as an alert in the row. Late reject shows it with focus on it |
| Keyboard | Tab order follows reading order on all 14 pages. No stop without a ring by script; ring seen on the year link |
| Live count | Inside `aria-live="polite"`. 3 days, 0.5 days and the zero text seen; nothing for a year such as 0002. Not heard with a screen reader |
| Colour not alone | Current year is bold with no underline and `aria-current="page"`; badges carry words |
| Tab titles | All 14 correct. Bad ids show "Page not found"; a refused `[id]` page shows "PeopleHub" |
| Nine form-page error screens | A temporary `throw` in `my-leave/apply/page.tsx` showed "Something went wrong" and "Try again", not "We can't load your leave.". Removed; the file has no diff. All nine `error.tsx` files are byte-identical |
| Section error screens | Code only |
| 320 px | No sideways page scroll on any of the 14 pages |
| Date hint "mm/dd/yyyy" | Not a finding (C2) |

**Not verified**: any real screen reader; browser zoom at 200% (320 px width was used); a browser
set to English (India or UK).

**Verdict**: Approve. No HIGH finding.

**How it was run**: a script in the session scratchpad drove the system Chrome with the Playwright
copy already in the npx cache, and ran the `axe-core` already in `node_modules`. Nothing was
installed. It used the running dev server on port 3000, which I left running.

**Things seen along the way**

- One scripted page load of `/my-leave/apply` passed 30 s, right after my code edits, while the
  script waited for the network to go quiet. The server then answered the same page in about 1 s,
  three requests in a row. I changed the script to wait for the page load, and later runs passed.
  No app code was changed for it.
- The dev server log has "cannot have a negative time stamp" browser errors on some not-found or
  refused pages. It comes from the browser's performance timing in development. Not checked on a
  production build.

**Database**: the checks cancelled one request and approved two. `npm run db:seed` ran last:
8 s, exit 0, 150 employees, 20 leave requests, `activity_log` 0, checksum
`d3f20e36478e2ad16fc7a791a352bc4d02b99009c4b6161cf37628917ea1f029` (same as `t002b-t030-builder.md`).

## 2. Files changed

From `git status --short`. Mine:

```text
 M app/(app)/approvals/page.tsx            (T058: status region)
 M app/(app)/leave-settings/page.tsx       (T058: status region)
 M app/(app)/my-leave/page.tsx             (T058: status region)
 M components/leave/approvals-table.tsx    (T058: "Reject" passed into the button's form)
 M components/leave/approve-button.tsx     (T058: "Approve" and "Reject" on one line)
 M scripts/measure.ts                      (T056)
 M specs/003-leave/tasks.md                (ticks T001, T002b, T030, T056, T057, T058; also holds C2 text)
?? specs/003-leave/delivery/batch-08-builder.md
```

Not mine (planner's C2 and the log): `contracts/changes.md`, `contracts/routes.md`, `plan.md`,
`quickstart.md`, `delivery/log.md`, `delivery/c2-planner.md`.

## 3. Test output

Run after the last code change.

```text
npm test
 Test Files  37 passed | 1 skipped (38)
      Tests  1551 passed | 1 skipped (1552)

npm run lint   → eslint, no errors
npm run build  → ✓ Compiled successfully, 17/17 pages
```

The skipped test is the race test, which runs only on request. `npm run db:check` and
`npm run test:race` were not run in this batch.

## 4. Questions (parked, none blocks)

- **Q1**: When the end date is before the start date, should the live count show nothing? Today it
  says "These dates have no working days. Choose other dates." The server then says "The end date
  can't be before the start date." Needs a line in `contracts/routes.md`, "Apply for leave".
- **Q2**: Optional wordings from T057. Contract and `text.ts` would change together.
  1. "Leave requests across it will use one more day." (remove holiday) is not true for a half
     day, which uses half a day, or for rejected and cancelled requests. Idea: "Leave requests
     across it may use more days." This is the one I would change.
  2. "<first name> has exited. This request can't be decided." → "… You can't approve or reject
     this request."
  3. "Leave requests across this date are counted again with the new list." → "We count leave
     requests across this date again with the new list."
  4. "This request can't be cancelled." → "You can't cancel this request."
- **Q3**: The profile notices from phase 2 (`components/people/profile.tsx`) have no live region
  either. Should they get the same fix? Outside this batch.
- **Q4**: After "Approve", should focus move to the notice? Should each "Cancel request" link name
  its request for screen readers? Both need contract text.

## 5. Deviations from the task text

1. **T056**: `/my-leave`, `/approvals` and `/leave-settings` were already in the script as menu
   sections, loaded for all six users, so nothing was added for them. Sara's leave is one row named
   `/people/<Sara's id>/leave`, to keep the table's columns. The address count in the first output
   line was adjusted to match.
2. **T057**: the task says to change the contract and the file together if a better wording is
   found. I was told not to edit 003 docs, so nothing was changed and the ideas are in Q2.
3. **T058**: Approvals' "Approve" component now takes the "Reject" link as its content. No new
   file, dependency or screen text. The new status regions repeat the notice's own words.

## 6. Parking-lot ideas

None added to `parking-lot.md` (told not to edit it). For the coordinator, if wanted:

- Give the phase 2 profile notices the same status region (Q3).
- Give the scrolling table box a name better than "Table", if Astryx allows it.
