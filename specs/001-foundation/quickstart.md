# Quickstart: Foundation (Phase 1)

How to go from a fresh clone to a running app with sample data, then check every acceptance
scenario in the spec. Scenario numbers such as "US1-2" mean User Story 1, scenario 2.

## What you need

- Node.js 22 and npm.
- One Supabase project, `peoplehub-dev`, in Singapore. The laptop and the live site both use it.
  "Enforce SSL on incoming connections" is switched on in its database settings.
- A Render account, connected to this repository.

## 1. Set up (once)

1. `npm ci`
2. Copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL`: the project → Connect → **Transaction pooler** string.
   - `DATABASE_ADMIN_URL`: the project → Connect → **Session pooler** string.
   - `SESSION_SECRET`: run `openssl rand -base64 32` and paste the result.
   - `COMPANY_TIME_ZONE=Asia/Kolkata`
3. `npm run db:migrate` creates the nine tables.
4. `npm run db:seed` loads the sample company. It prints the target first, and refuses if
   `DATABASE_ADMIN_URL` and `DATABASE_URL` name different projects.

The live site reads the same database. A seed or a migration changes what it shows at once.

## 2. Check the rules (no browser needed)

| Command | It passes when | Covers |
|---|---|---|
| `npm test` | Type checking passes and every test is green | US2-2, US2-3, US2-4, US2-5, FR-015, SC-003 |
| `npm run db:check` | Every bad change is refused; nine tables; no balance column | FR-016, FR-017, FR-018 |
| `npm run db:seed -- --dry-run` twice | Both runs print the same counts and checksum | US3-2, SC-005 |
| `npm run build` | The build succeeds | Server-only code is not in the browser bundle |

US2-2 to US2-4 (a manager and a non-report; an employee and someone else; Priya and her own
request) have no screen in this phase. The permission tests are their check.

## 3. Run it

`npm run dev`, then open http://localhost:3000.

## 4. Walkthrough

Use one browser window. Tick each line.

### Before signing in

- [ ] Open `/`. You land on the sign-in list. (US1-1)
- [ ] Open `/activity-log` and `/nothing-here`. Both send you to the sign-in list. (Edge: not signed in)
- [ ] The page says it is a demo with sample data. (FR-005)
- [ ] It lists six people in this order: Priya, Arjun, Sara, Vikram, Kabir, Meera. Each has a label.
      No Exited person is listed. (FR-002, FR-012)

### Priya, HR Admin

- [ ] Choose "Sign in as Priya, HR Admin". You see "Priya Nair" and "HR Admin". (US1-2, SC-001)
- [ ] The menu shows all eight sections: Home, People, My leave, Approvals, Leave settings,
      Onboarding, Activity log, HR assistant. (FR-007)
- [ ] Open each one. Each shows a line naming the phase that adds it. (US1-7)
- [ ] Open `/nothing-here`. You see "Page not found" and a link home. (Edge: unknown address)

### Arjun, Manager

- [ ] Choose "Switch user", then Arjun. The name, role and menu change at once. (US1-6)
- [ ] Press the browser's Back button. You do not see Priya's page. (Edge: stale page)
- [ ] The menu shows Home, People, My leave, Approvals, Onboarding, HR assistant. It does not show
      Leave settings or Activity log. (US1-3)
- [ ] Type `/leave-settings`, then `/activity-log`. Each shows "You don't have access to this" and
      a link home. (US2-1, FR-013)

### Sara, Employee

- [ ] Switch to Sara. The menu shows Home, People, My leave, HR assistant only. (US1-4)
- [ ] Type `/approvals`, `/leave-settings`, `/onboarding` and `/activity-log`. Each shows "You
      don't have access to this". None crashes or shows a blank page. (US2-1, SC-004)

### Vikram, manager with no manager

- [ ] Switch to Vikram. He gets the same shell and menu as Arjun. (Edge: no manager)

### Kabir, new hire

- [ ] Switch to Kabir. The menu is Sara's menu plus Onboarding. (US1-5)
- [ ] Type `/approvals`. You see "You don't have access to this".

### Meera, manager with 12 reports

- [ ] Switch to Meera. She gets the Manager menu. (US3-3, with the count checked below)

### Two browsers

- [ ] Sign in as Sara in a second browser. Switch user in the first. Sara stays signed in in the
      second. (Edge: two browsers)

## 5. Check the sample data

`npm run db:seed` prints these counts. Compare them with `data-model.md`. (US3-1, US3-3)

- [ ] About 150 employees, 6 departments, 4 leave types, 1 policy, 0 log entries.
- [ ] Holidays and allocations exist for 2026 and 2027. 26 January is a holiday in both years.
- [ ] "Edge cases: no-manager 1, onboarding 5, exited 3, twelve-reports 1" is printed.
- [ ] Run it again. The counts and the checksum are the same. (US3-2)

## 6. Check an exit takes effect at once

- [ ] Sign in as Sara. In the database, set her status to `exited` with an exit date. Reload.
      You are sent to the sign-in list, and Sara is no longer on it. (FR-012)
- [ ] Run `npm run db:seed` to put the data back.

## 7. Check the status address

- [ ] Open `/api/status`. It shows `{"version":"dev","status":"healthy"}` and nothing else. (US4-1)
- [ ] Stop the app. Start it with a wrong `DATABASE_URL`. `/api/status` shows
      `"status":"cant_reach_data"`, and the sign-in page shows "We can't load the sample users.
      Try again." (US4-2)

## 8. Check the speed

1. `npm run db:seed -- --size 500`
2. `npm run build && npm start`
3. Open `/sign-in` in the browser once, so the app is warm.
4. `npm run measure`

- [ ] Every address is under 2 seconds for all six users. (SC-006)
- [ ] `npm run db:seed` again to return to 150 people.

## 9. Deploy and check the live site

1. On Render, set `DATABASE_URL`, `SESSION_SECRET` and `COMPANY_TIME_ZONE` to the same values as
   `.env.local`.
2. `npm run db:migrate`, then `npm run db:seed`, so the database is up to date and holds 150 people.
3. Ship `release/0.1.0` to `main` (see "Open Points" in `plan.md`).

- [ ] `/api/status` on the live URL shows the commit you shipped, within a minute of the deploy
      finishing. (SC-007, FR-022)
- [ ] Repeat section 4 on the live URL.
- [ ] Open `/sign-in` on the live URL once, so the app is warm. Then
      `npm run measure -- --url <live URL>` passes.

Phase 1 is done when every box above is ticked on the live URL (PRD §7, phase 1 exit).
