# Batch 10: builder report (T027 to T031)

Date: 2026-12-04. Stopped after T031. Nothing committed.

T027 to T030 are done and ticked. **T031 is run but not ticked:** one quickstart line fails, and the
fix belongs to T034. `npm test`, lint and build pass.

## 1. Tasks

| Task | State | Who |
|---|---|---|
| T027 `[Rule]` | Done, ticked | Opus subagent (it also made the later comment fix) |
| T028 | Done, ticked | builder |
| T029 | Done, ticked | builder |
| T030 | Done, ticked | builder |
| T031 | Run. **Not ticked** (see section 4) | builder |

## 2. Files changed (`git status --short -uall`)

```
 D app/page.tsx                              (removed, as T030 says)
 M specs/001-foundation/tasks.md             (ticks for T027 to T030)
?? app/(app)/activity-log/page.tsx
?? app/(app)/approvals/page.tsx
?? app/(app)/assistant/page.tsx
?? app/(app)/error.tsx
?? app/(app)/layout.tsx
?? app/(app)/leave-settings/page.tsx
?? app/(app)/loading.tsx
?? app/(app)/my-leave/page.tsx
?? app/(app)/onboarding/page.tsx
?? app/(app)/page.tsx
?? app/(app)/people/page.tsx
?? app/sign-in/actions.ts
?? app/sign-in/error.tsx
?? app/sign-in/loading.tsx
?? app/sign-in/page.tsx
?? components/shell/menu.tsx
?? components/shell/person-badge.tsx
?? components/shell/shell.tsx
?? components/shell/switch-user-button.tsx
?? components/sign-in/sign-in-entry.tsx
?? components/sign-in/sign-in-list.tsx
?? specs/001-foundation/delivery/batch-10-builder.md   (this report)
```

Also in the tree, not mine: `specs/001-foundation/delivery/log.md` (modified) and
`specs/001-foundation/delivery/phase-foundational-reviewer.md` (new).

Screenshots, outside the repo, in `/home/joj/work/apply/fde/people-hub-media/phase-1/raw/`:
`01-sign-in`, `02-priya-home`, `03-priya-people`, `04-priya-my-leave`, `05-priya-approvals`,
`06-priya-leave-settings`, `07-priya-onboarding`, `08-priya-activity-log`, `09-priya-assistant`,
`10-priya-page-not-found`, `11-arjun-home`, `12-sara-home`, `13-vikram-home`, `14-kabir-home`,
`15-meera-home`, `16-sign-in-refused` (all `.png`, full page, 1280 wide window setting).
The Next.js dev-tools badge covered "Switch user", so all were retaken with that dev-only badge
hidden in the page.

## 3. Test output (final run)

```
 Test Files  8 passed (8)
      Tests  113 passed (113)
```

`npm run lint`: exit 0. `npm run build`: passes; `/sign-in` and the eight section pages are all
rendered per request (`ƒ`).

One earlier `npm test` failed in `tsc` on `.next/types/validator.ts` (it still named the removed
`app/page.tsx`). It was stale generated output; after `npm run build` the tests passed.

No test file was added: T027 to T030 name none, and `checkSignIn` is covered by T010. The Opus
subagent checked both actions with a temporary test in the scratchpad, then deleted it.

## 4. Browser check (T031)

`npm run dev`, `chrome-devtools-axi`, session `builder`. The console showed no errors.
`quickstart.md` was not edited (builders may not); the results are here.

| Quickstart section 4 line | Result |
|---|---|
| Before sign-in: `/` lands on the sign-in list | pass |
| Before sign-in: `/activity-log` and `/nothing-here` go to the sign-in list | **FAIL**: `/activity-log` passes; `/nothing-here` shows "Page not found" (404) |
| The page says it is a demo with sample data | pass |
| Six people in order, each with a label; no one else listed | pass |
| Priya: one click, "Priya Nair", "HR Admin" | pass |
| Priya: menu shows all eight sections | pass |
| Priya: each section shows its phase line | pass (all eight) |
| Priya: `/nothing-here` shows "Page not found" and a link home | pass (shown without the shell) |
| Arjun: name, role and menu change at once after "Switch user" | pass |
| Arjun: menu has Home, People, My leave, Approvals, Onboarding, HR assistant only | pass |
| Sara: menu has Home, People, My leave, HR assistant only | pass |
| Vikram: same shell and menu as Arjun | pass |
| Kabir: Sara's menu plus Onboarding | pass |
| Meera: Manager menu | pass |

| Scenario | Result |
|---|---|
| US1-1 any page, signed out, shows the sign-in list | **FAIL for unknown addresses only** |
| US1-2, US1-3, US1-4, US1-5, US1-6, US1-7 | pass |

**The failing line:** an unknown address only runs the sign-in check once
`app/(app)/[...rest]/page.tsx` exists. That is T034 (`[Rule]`, next phase). I did not build it.
T031 says "Fix what fails", so I left T031 unticked. Please either tick it with this line carried
to T034 and T037, or have me re-check after T034.

Extra observations:
- Back after a switch (Priya on People, switch, Arjun): Back shows the sign-in list; Back again
  shows People drawn for Arjun. Nothing of Priya's was seen. After Meera switched out, Back stayed
  on the sign-in list.
- `/sign-in?error=cant_sign_in`, typed, shows "That person can't sign in." A forged id was not
  posted from the browser (the subagent's temporary test covered the action).

**Not run:** typed refused addresses and the two-browser case (T037); sign-in loading, error and
empty states; signed-in loading and error screens; the `Cache-Control: no-store` header on signed-in
pages; narrow screens; a browser check of the production build.

## 5. Questions

1. **"Full page load" is not what happens (for the planner).** `contracts/routes.md` "Actions" says
   sign-in and switch are "form posts followed by a full page load", and `research.md` section 4
   relies on that to drop the in-page router's cache. T027 asks for server actions. In the browser,
   a value set on `window` survived "Switch user", sign-in and Back, so there is no full page load.
   Next's own guide says a server action redirect is a client-side navigation when JavaScript is on
   (`node_modules/next/dist/docs/app/guides/redirecting.md`, line 83, as read by the subagent).
   The Back checks above still passed. Options:
   - Change the two documents to say "in-page navigation", and re-check stale content on the
     production build (T037).
   - Post plain forms to route handlers that answer 303. This needs new routes, new public-list
     entries and a change to T027; the subagent inferred, and did not test, that it gives a full load.
   - Force a reload from a small client component after the action (more parts; not checked).
2. **T031 and T034:** see section 4.

## 6. Deviations from the task text

- T027: the refusal test also has `typeof employeeId !== "string"`, so TypeScript accepts the id
  without a cast. Behaviour is the same.
- T027: the file's header comment first claimed a full page load. The same Opus subagent corrected
  the comment only.
- T031: not ticked, and one line not fixed (section 4). Quickstart boxes not ticked in the file.
- Otherwise none.

Choices the text left open:
- Role labels live in `components/shell/person-badge.tsx` and the sign-in entry imports them. The
  plan names the shell, menu, person badge and "Switch user" button under `components/shell/`.
- The menu is a small client component so it can mark the current page.
- The sign-in error screen keeps the "Sign in to PeopleHub" heading above the message.

## 7. Parking-lot ideas

None added.
