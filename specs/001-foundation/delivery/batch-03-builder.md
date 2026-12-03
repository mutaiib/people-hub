# Batch 03: builder report (T009, T026)

Date: 2026-12-03. Stopped after T026. Nothing committed.

## 1. Tasks done

| Task | Result | Done-check |
|---|---|---|
| T009 | Done, ticked | Types only. `npm test` type-checks it. `ACTIONS` has the 12 names in the contract table |
| T026 | Done, ticked | `npm run build` passes |

Neither task is tagged `[Rule]`, and I judged neither to fit the `[Rule]` list (T009 holds no logic). No Opus subagent ran.

## 2. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M specs/001-foundation/tasks.md          (ticks for T009 and T026 only)
 M specs/001-foundation/delivery/log.md   (not mine: the coordinator's lines)
?? app/global-error.tsx
?? app/not-found.tsx
?? components/no-access.tsx
?? components/placeholder.tsx
?? components/reload-on-restore.tsx
?? lib/types.ts
?? specs/001-foundation/delivery/batch-03-builder.md   (this report)
```

Exports: `NoAccess`, `Placeholder` (props `title`, `text`) and `ReloadOnRestore`. `lib/types.ts` also exports the types named in T009; an empty manager is `managerId: null`.

Astryx components used, each looked up first with `npx astryx component <Name>`: `EmptyState`, `Link`, `Button`, `Heading`, `Text`, `VStack`. (I also read `Center`, and did not use it.) No custom CSS.

## 3. Test output

`npm test`: exit 0.

```
 RUN  v5.1.2 /home/joj/work/apply/fde/people-hub

No test files found, exiting with code 0

include: **/*.test.ts
exclude:  **/node_modules/**, **/.git/**
```

`npm run lint`: exit 0. `npm run build`: exit 0 (routes `/`, `/_not-found`).

**Screen check.** The shared components have no address yet, so I copied the app to the scratchpad (no `.env` files), added three temporary pages there, built it, and opened it with `CHROME_DEVTOOLS_AXI_SESSION=builder`, auto-connect unset. Nothing temporary was added to the repo. The server and browser are stopped.

| Screen | Seen |
|---|---|
| No access | H1 "You don't have access to this", link "Go to Home" → `/` |
| Placeholder | H1 "People", line "The employee directory arrives in phase 2." |
| Unknown address `/nothing-here` | HTTP 404, H1 "Page not found", link "Go to Home" → `/` |
| Global error (a page that throws) | H1 "Something went wrong", button "Try again". A click asked the server again (error count in its log went from 2 to 3) |
| Reload on restore | `pageshow` with `persisted: false`: no reload. With `persisted: true`: the page reloaded |

All four screens used the theme font, `lang="en"` and the title "PeopleHub". The reload was tested with a made event, not a real Back button; the real case is in T031 and T037.

## 4. Questions

None that blocked. One note on wording sources:
- "Something went wrong" is not in `contracts/routes.md`. I copied it from T026, and `research.md` section 4 has the same words (with "Try again"). "You don't have access to this", "Go to Home" and "Page not found" are in `contracts/routes.md`, word for word. Should the planner add the error screen's text to the contract? T048 compares screen text with that file.

## 5. Deviations from the task text

None. Choices the task text left open:
- The "Go to Home" links use Astryx `Link`; "Try again" is an Astryx `Button`.
- `app/not-found.tsx` and `app/global-error.tsx` wrap their content in a `<main>`. `NoAccess` and `Placeholder` do not, because they will sit inside the shell (T029, T030).
- `app/global-error.tsx` replaces the root layout, so it imports `globals.css` and `Providers` itself and sets the browser tab title "PeopleHub". It uses the `retry` prop, as the Next.js 16.5 docs in `node_modules` show.

## 6. Parking-lot ideas

None.
