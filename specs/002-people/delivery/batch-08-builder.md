# Batch 08: builder report (002-people)

Asked for: the B8 catch-up, reviewer finding m2, then T063. Builder: Sonnet 5.5. Nothing committed.

**B8 catch-up: done. m2: mostly checked, no code change; form-page loading screens not seen.
T063: NOT done and not ticked. The connection never met the "about 100 ms" start condition, so the
speed run and SC-001 were not run. The hung query came back twice (section 4).**

The database ends clean: reseeded at 08:48 in 14 s. 150 employees, activity log 0, 20 leave
requests. No open queries afterwards.

## 1. B8 catch-up (no `[Rule]` task)

| Task | File | Change |
|---|---|---|
| T051 | `components/people/exit-confirm.tsx` | After a refused exit it shows the message only. The second back link is gone |
| T061 | `components/people/text.ts` | `formatDate` uses `isCalendarDate` |
| T061 | `components/people/employee-form.tsx` | Uses `NO_MANAGER` |

Tests added first and seen failing (3 failed, 11 passed in `components/`):

- `components/people/exit-confirm.test.ts` (new): both refusals show the message, no link and no
  button; before a refusal the text, button and Cancel show. It renders the component to HTML and
  stands in for `useActionState`.
- `components/people/text.test.ts`: `formatDate("0050-01-01")` comes back as typed. The old copy
  of the check showed "1 January 50". This is the one difference between the two checks.

`NO_MANAGER` changes no behaviour, so it has no new test. The refused exit was not repeated in a
browser; the new test covers it.

## 2. Checks

| Command | Result |
|---|---|
| `npm test` | pass: type check clean, 28 files, 962 tests |
| `npm run lint` | pass |
| `npm run build` | pass |
| `npm run db:check` | pass: every line PASS |

## 3. Reviewer m2: loading and error states at run time

Production build, signed in as Priya. To force errors I used a preload kept outside the repo that
sends my local server's database connections through a relay I could cut or slow. No repo file or
database row was changed for it. Each form was submitted only after `/api/status` answered 503. I
did not count log rows before the final reload.

### Loading

| Move | Result |
|---|---|
| Home → directory | pass: "Loading" for screen readers and a skeleton (10 blocks), then "People" at about 1.1 s |
| Directory → profile | pass: the same, profile skeleton (15 blocks), then the name at about 1.7 s |
| To add, edit, exit and contact; search submit | **not seen**: the script hit the hung query (section 4) |

The two passes were at the connection's own speed (my first relay was not yet in the path).

### Unknown ids

All 8 pass: `/people/<unused id>` and `/people/not-an-id`, each alone and with `/edit`, `/exit` and
`/contact`, show "Page not found", "Go to Home", the menu, and the tab title
"Page not found · PeopleHub".

### Errors, database cut, moving inside the app

| Page | While loading | On submit |
|---|---|---|
| Directory | "We can't load the directory." and "Try again" | – |
| Profile | "We can't load this profile." and "Try again" | – |
| Add | "Something went wrong" and "Try again" | the same |
| Edit | the same | the same |
| Exit | the same | the same |
| Contact | the same | the same |

All match `contracts/routes.md` (B5). The error screen took up to about 10 s to appear (0.5 s in
one case).

### Two things worth knowing (no code changed)

1. **Opening or reloading an address while the database is down** (tried: directory, profile, edit)
   shows "Something went wrong" with no menu, not the page's own text. The read of the signed-in
   person in the layout (phase 1) fails before the page does. I did not count this as breaking
   `routes.md`. See question 1.
2. **"Try again" does not always work at once after the database is back.** Clicked 2.5 s after,
   and again about every 9 s, it usually needed three clicks, showing "Something went wrong"
   without the menu in between. One single click 25 s after worked. The server logged
   `write CONNECTION_CLOSED`. My guess is the database client's wait before reconnecting; not
   verified. The cut was simulated, so a real outage may differ.

## 4. The hung query came back (twice, four queries each time)

| | First | Second |
|---|---|---|
| Started | about 08:11 | about 08:30:34 |
| Server | `npm start`. The relay was loaded but **not** in the path | `npm start` with the relay in the path, slow mode (it delayed what the app sent by 0.7 s) |
| Queries | 3 reads of one employee by id, 1 direct-reports read | 2 and 2 |
| In the database | active, waiting on `ClientRead`, no blocker | the same |
| In the app | `/sign-in` did not finish in 30 s; browser navigation timed out | browser script timed out; local `/api/status` answered 503 |
| Cleared | 08:16:47: about 5.5 minutes, and about 2 minutes after I stopped the server | by 08:35:04: about 4.5 minutes |

- With batch 07 that makes four times. The first one here ran the app's own code and connection
  path. The second is less clean, because my relay was slowing it.
- In the first, the operating system showed everything the app sent as received by the other end,
  and nothing left to send. **Cause still not verified.**
- Stopping the app did not free the queries at once. I did not end them by hand.
- I changed no code. After the second one I stopped the browser checks.

**This is new information for the B8 decision** ("no change to `lib/data/db.ts` before 0.2.0").
It has now happened on a production build and left the local app unable to answer. I suggest the
planner looks again before T064, with the ready-made T069 in `batch-07-planner.md` part 2. As that
note says, a client time limit frees the app but may not clear the query in the database.

## 5. T063

| Part | Result |
|---|---|
| Section 2 (four commands) | pass (section 2 above) |
| Start condition: `/api/status` about 100 ms | **fail** |
| Section 3 walkthrough | **not run again** in this batch (batch 07 section 5 has the last run, before B8) |
| Section 4, size 500 (SC-008) | **not run** |
| SC-001 timing | **not run** |
| Final `npm run db:seed` | done, 14 s, inside the 3-minute rule |

`/api/status` on a clean production server, no relay:

| Time | Median | Range |
|---|---|---|
| 08:35 (15 loads) | 237 ms | 121 to 751 ms |
| 08:38 to 08:48 (six rounds of 11) | 267 to 397 ms | 119 to 1016 ms |

An unrelated website took 0.17 to 0.63 s at about 08:35, so I read this as the connection from
this laptop. Not verified.

## 6. Questions

1. On a full page load with the database down, is the app-wide "Something went wrong" right for
   `/people` and a profile? If yes, one line in `routes.md` would say so.
2. Does section 4 above change the B8 decision on a query time limit?
3. T063 needs a better connection, or the owner's word that T065 (live speed) may stand in for it.

## 7. Deviations and other notes

1. T063 stopped at its start condition; section 3 was not repeated.
2. m2: four form-page loading screens and the search submit were not seen at run time.
3. I made a temporary read-only script, `scripts/.b08-activity.tmp.ts`, to list open queries, and
   deleted it. The relay stays in the session scratchpad only.
4. The optional `speckit-git-commit` hooks were not run.
5. Not added to the parking lot; suggested lines: "After a database outage, 'Try again' can fail
   for about 20 seconds"; "The hung query: four times now (batch-08-builder.md 4)".
6. `specs/002-people/delivery/log.md` shows as changed; that edit is the coordinator's.

## 8. Files changed

```text
 M components/people/employee-form.tsx    B8 T061
 M components/people/exit-confirm.tsx     B8 T051
 M components/people/text.test.ts         B8 T061 test
 M components/people/text.ts              B8 T061
?? components/people/exit-confirm.test.ts B8 T051 test
?? specs/002-people/delivery/batch-08-builder.md
```
