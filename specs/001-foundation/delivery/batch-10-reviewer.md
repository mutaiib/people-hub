VERDICT: PASS

# Batch 10 review: T027, T028, T029, T030, T031

Reviewer (Opus). Read-only. I reviewed only uncommitted changes, and only the files the batch touched: `app/page.tsx` (deleted), `specs/001-foundation/tasks.md` (ticks), and new files under `app/(app)/`, `app/sign-in/`, `components/shell/` and `components/sign-in/`. I read each new file in full. I did not open `.delivery/`, `specs/001-foundation/delivery/` (except the builder report I was given), `.env*.local` or `phase-foundational-reviewer.md`.

## 0. Checks run

| Check | Result |
|---|---|
| `npm test` | 8 files, 113 tests pass (tsc clean) |
| `npm run lint` | exit 0 |
| `npm run build` | not rerun by me. The builder's dev server shares `.next`. The builder reports it passes with every page rendered per request (`ƒ`) |
| T027 [Rule] done on Opus | yes, an Opus subagent (batch-10-builder.md:14) |

## 1. Task by task

| Task | Checked against | Result |
|---|---|---|
| T027 | tasks.md T027; research.md §1; contracts/routes.md "Actions" | `signIn`: reads `employeeId`, runs `listDemoUsers()` then `checkSignIn`; on refusal it redirects to `/sign-in?error=cant_sign_in`, otherwise it calls `setSession(id)` and redirects to `/` (`app/sign-in/actions.ts:14-26`). `switchUser`: `clearSession()` then redirects to `/sign-in` (`:29-32`). Both are plain `<form action>` posts. The extra `typeof` check (deviation 1) changes no behaviour. **OK** |
| T028 | contracts/routes.md "The sign-in page"; T028 | Heading, notice, "That person can't sign in.", the empty state text, the error text with "Try again", and the loading skeleton are all word for word. Button text is `Sign in as <first name>, <role label>`, with the note below. `searchParams` is awaited. **OK** |
| T029 | contracts/routes.md "Every signed-in page shows"; T029 | The layout calls `requireUser()`. The shell shows "PeopleHub", the full name and role label, the menu from `visibleSections(user)` only, and a "Switch user" form posting to `switchUser`. It includes `<ReloadOnRestore />`, plus `loading.tsx` and `error.tsx` with the exact text. `ROLE_LABELS` holds display labels, not access rules, so it is not a second who-sees-what list. File placement matches plan.md:161. **OK** |
| T030 | T030; contracts/routes.md placeholder table | All eight pages start with `authorize('section.view', { kind: 'section', section: '<id>' })`, show `<NoAccess />` on refusal, and otherwise show `<Placeholder>` with the label and phase text from `SECTIONS` (text checked against routes.md). The scaffold `app/page.tsx` is gone. **OK** |
| T031 | quickstart.md §4; T031 | Left unticked, correctly. The one failing line (a signed-out visitor at an unknown address sees "Page not found" instead of the sign-in list) is the catch-all route in research.md §4 and contracts/routes.md ("anything else: signed-in check, then Page not found"). That is T034. It is not a defect in this batch. Whether to tick T031 now and carry that line to T034/T037, or re-check after T034, is the coordinator's call. Either choice fits the docs |

## 2. The builder's question: no full page load. Can the router cache show the previous person?

**Short answer: it is safe. No previous person's content can come from the in-page router after sign-in or "Switch user". But the two documents describe the mechanism wrongly. That is a docs fix for the planner, not a code fix.**

What Next 16.5 actually does (I read the installed source, not only the guide):

1. **A cookie change in a server action marks the response as "revalidated".** `node_modules/next/dist/server/app-render/action-handler.js:121-124`: if the action changed any cookie (`getModifiedCookieValues(requestStore.mutableCookies).length`), the server sets `x-action-revalidated` to "static and dynamic". `setSession` sets `ph_session` and `clearSession` deletes it, so both actions always trigger this.
2. **On that header, the browser drops all of its cached pages.** `node_modules/next/dist/client/components/router-reducer/reducers/server-action-reducer.js:224-240`: `invalidateBfCache()` clears the router's own back/forward cache, and `invalidateEntirePrefetchCache()` clears every prefetched page.
3. **The redirect target is drawn for the new person.** `action-handler.js:89-99` copies the cookie the action just set or deleted into the request before the redirect target renders, so `/` renders for the new person and `/sign-in` renders signed out.
4. **The browser's own back-forward cache** is handled by `<ReloadOnRestore />`, as research.md §4 says.
5. **`Cache-Control: no-store` on signed-in pages** (routes.md, research.md §4) comes from Next itself. Every signed-in page is dynamic because the layout reads cookies, and Next sends `private, no-cache, no-store, max-age=0, must-revalidate` for dynamic pages (`node_modules/next/dist/docs/app/guides/self-hosting.md:99`). The builder did not check the header. T037 can confirm it on the production build.

The builder's browser result agrees: after switching from Priya to Arjun, Back showed the sign-in list, and Back again showed People drawn for Arjun, with nothing of Priya's.

### Finding D1 — minor — docs, not code (for the planner)

- **Where:** `specs/001-foundation/contracts/routes.md`, the line after the Actions table ("Both are form posts followed by a full page load."), and research.md §4, "No stale content after a switch", second bullet ("That is a full page load, which drops anything the browser's in-page router had kept").
- **What's wrong:** with JavaScript on, there is no full page load (batch-10-builder.md §5 Q1; `node_modules/next/dist/docs/app/guides/redirecting.md:83`). The outcome the docs promise still holds, through the mechanism in points 1–3 above.
- **Fix:** reword both lines to say the redirect is an in-page navigation, and that because the action sets or deletes the session cookie, Next drops every page the browser had cached. Cite the two source files above. Keep T037's stale-content check, and run it on the production build (`next build && next start`), because this relies on how Next behaves. No change to T027 and no new routes. The builder's options 2 and 3 are not needed.

### Note for T037 (not a finding)

The cache clearing in point 2 happens only in the tab that ran the action. A second tab of the same browser still shows whatever it last drew, and its own Back stays as it was until it navigates. Any navigation in that tab renders fresh with the new cookie. research.md §1 sets one signed-in person per browser, and T037 tests two browsers, not two tabs. The planner may want to say whether two tabs need a line in quickstart.md. I am not asking for a change.

## 3. Other checks, nothing found

- The guard runs before data on every section page. An Exited or missing person is sent to `/sign-in` by the layout and by each page. Refusals render inside the shell.
- No new data function, table, route, dependency or screen text beyond what routes.md and plan.md name. `app/sign-in/actions.ts` is under `/sign-in`, which is on the public list (research.md §3), so it needs no grant.
- Server actions are public endpoints: `signIn` trusts nothing from the form beyond what `checkSignIn` allows, and `switchUser` only clears the caller's own cookie. Next checks that the request comes from the same site before running an action (the Origin/Host check in `action-handler.js`).
- Scope: no parking-lot items, nothing extra.
