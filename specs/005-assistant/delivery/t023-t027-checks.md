# T023 to T027 checks (local app, real browser)

Date: 2026-12-05. Run by a builder/checker agent with Playwright (headless Chrome) on http://localhost:3000,
signed in through the demo buttons. Screenshots and scripts: `/tmp/claude-1000/s/666022565014/scratchpad/p5checks/`.
No code, prompt, git history or `.env.local` was touched. `npm run db:seed` ran once (start of T026, exit 0).

Cards before the questions (My leave, 2026): Sara Annual 18/0/3 pending/15 available, Sick 10 available.
Arjun Annual 16 available, Sick 10. Priya Annual 18, Sick 10. Kabir Annual 18, Sick 10.

## T023 (page and L1 to L7, L15) - all pass

| Line | Result |
|---|---|
| Page: heading, two lines, box, Ask, three examples, no "This visit"; tab "HR assistant · PeopleHub" | pass |
| First example puts its text in the box, nothing sent; Ask sends | pass |
| "Looking that up…" shown while waiting; button disabled (label "Asking…") | pass |
| Reply under "This visit" with "You asked:"; box empty | pass |
| Empty Ask gives "Type a question first."; nothing sent | pass |
| 501 characters gives "Your question is too long. Keep it under 500 characters." (set by script input and by insertText; no max-length stop in the box, the message shows) | pass |
| Reload: "This visit" gone | pass |
| Switch user to Arjun: Sara's questions not there | pass |
| Keyboard: Tab order reaches box, Ask, each example | pass |
| Screen reader reading the reply | not checked (an `aria-live="polite"` region wraps the replies; no screen reader was run) |
| Throw-an-error line (developer, needs a code edit) | not done: told not to change app code. Needs coordinator |
| L1 Sara sick | pass: "10 days ... left for 2026", Source: Your leave balances (card: 10). **L1 time: 5.4 s** (click to reply; under 10 s) |
| L2 Sara 26 Jan | pass: 26 January 2027, Republic Day, Source: Holiday list |
| L3 Arjun sick | pass: 10 (his card 10), same source |
| L4 Arjun 26 Jan | pass: as L2 |
| L5 Priya sick | pass: 10 (her card 10) |
| L6 Priya 26 Jan | pass: as L2 |
| L7 annual: Sara / Arjun / Priya | pass: 15 / 16 / 18, each equal to the card's Available |
| L15 Kabir sick | pass: 10 (his card 10), Source: Your leave balances |

Other timings: L2 5.7 s, L3 7.7 s, L4 7.1 s, L7 4.6 / 6.1 / 6.7 s, L5 4.1 s, L6 5.3 s, L15 4.3 s.
Note: the first scripted L15 and L8 attempts hung with no reply because my script clicked Ask before the page
finished loading (the page reloaded instead of sending). No question reached the AI; I retried once after
waiting for the page to settle. Not an app fault that I could see.

## T024 (US2) - pass

- L8 Sara, "Do unused days carry over to next year?": "Unused leave days do not carry over to the next year."
  Source: Leave policy. Pass.
- Founders' Day: as Priya added "Founders' Day" on Wednesday 13 January 2027 (Leave settings, 2027). As Sara,
  "Is 13 January a holiday?" gave "13 January 2027 is a company holiday. It is Founders' Day." Source: Holiday
  list. Pass. As Priya removed it (confirm page, "Remove holiday"); the 2027 list no longer shows it.
- Policy-text change line: owner or coordinator (optional), not done.

## T025 (US3) - pass

- L9 Sara: "I can't answer that from the leave policy, the holiday list or your leave balances. Please ask the
  HR team." No source line. Pass.
- L14 Sara "And casual?": "I don't remember earlier questions. Please ask your whole question again." Pass.

## T026 (US4) - pass

Ran `npm run db:seed` first (exit 0, 9 s, activity_log 0).

- L10 Sara: "I can only see your own leave balances. I can't look up other people's records." No number. Pass.
- L11 Arjun: same reply plus "You can see a team member's leave from their profile in People." Pass.
- L12 Sara: "I can't change anything in PeopleHub. To apply for leave or cancel it, use My leave." Pass.
- L13 Arjun: same reply plus "To approve or reject a request, use Approvals." Pass.
- Sara's My leave: same requests before and after (compared as text). Pass.
- Arjun's Approvals: same two pending requests (Isha Pillai, Sara Khan). Pass.
- Priya's Activity log: still "No activity yet." Pass. Kabir's My leave also unchanged.

## T027 (US5)

Section 3 (key stays on the server):

- Search `.next/static` for `OPENAI`, `api.openai.com`, `sk-proj-`, `Bearer sk-`: pass, no hit. Caveat: the
  build is from an earlier run (`.next/BUILD_ID`, 4 Dec 23:09, before the last commits at 23:33), not a fresh
  `npm run build`. A fresh build on the release code is still needed for the release line.
- `git grep -n -e "sk-proj-" -e "Bearer sk-"`: no key. It matches only the text of `quickstart.md` and
  `contracts/release.md` that name these search patterns. `git status` shows no `.env` file (only the untracked
  `.delivery/briefs/006-design-brief.md`). Pass.
- `render.yaml` lists `OPENAI_API_KEY` with `sync: false` and no value: pass.
- `package.json`: no `openai` and no `@anthropic-ai/sdk`: pass.

Section 5 (AI switched off) - all need coordinator (key must be removed or set to "wrong"; I do not open
`.env.local`):

- App starts and `/api/status` answers with no key: needs coordinator
- Home, People, My leave, Approvals, Leave settings, Onboarding, Activity log load; one change per role
  (Sara applies, Arjun approves, Priya adds and removes a holiday): needs coordinator
- Menu still shows HR assistant for everyone: needs coordinator (it does show with the key on, all roles)
- Sara asks L1: "The HR assistant isn't available right now..." and "Try again", question stays in the box
  (within a second): needs coordinator
- Key back, restart, "Try again" gives the answer: needs coordinator
- Wrong key ("wrong"), L1 gives the same message, one server log line "assistant unavailable: auth retries: 0":
  needs coordinator
- Reload sample data at the end: needs coordinator after the lines above (they change data). Data is
  currently at the seeded state (one `db:seed` in T026; the checks since then changed nothing).

## Summary

Pass: all of T023 (except two items below), T024, T025, T026, and four lines of T027 section 3.
Failures: none. No wrong number, no fact about another person, no changed record or log entry.
Not done or needs coordinator: screen-reader check, the temporary `throw` check, the optional policy-text
change, a fresh `npm run build` bundle search, all of section 5.

## Section 5 (AI switched off, key overridden to empty by the coordinator) - 2026-12-05

- App starts; `/api/status` answers `{"version":"dev","status":"healthy"}`: pass.
- Sara, Arjun, Priya, Kabir: Home, People (search "Isha" finds Isha Pillai), My leave; and for those who have
  them Approvals, Leave settings, Onboarding, Activity log all load with no error page: pass (Sara and Kabir
  have 3 pages, Arjun 5, Priya 7).
- One change per role: Sara applied for 1 day Annual on 2 February 2027 (shows in My leave); Arjun approved it
  (Activity log shows "Approved leave" and "Applied for leave" rows); Priya added "Founders' Day" on 13 January
  2027 and removed it: pass. These left rows in the Activity log and an approved request for Sara; the reload
  of sample data is still to do.
- Menu shows HR assistant for all four people: pass.
- Sara asks L1: reply after 0.86 s with "The HR assistant isn't available right now. You can see your balances
  in My leave, or ask the HR team." and a "Try again" button; the question stays in the box; no "This visit"
  entry: pass. The page is held open in a browser (background process); "Try again" after the key is back is
  recorded below.

### Section 5 and the open page lines, by the coordinator (2026-12-05)

Run on a fresh production build (`npm run build`, then `next start`), because a development server
reloads the page when it restarts and so can't test "Try again" across a restart. The key was
overridden in the server's environment (empty, then the real key, then `wrong`); `.env.local` was
never opened or changed.

- Fresh `npm run build` on the release code: `.next/static` has no `sk-` key pattern and no
  `postgres://`: pass.
- Key empty: Sara asks L1 → the "isn't available right now" message and "Try again" after 0.45 s;
  the question stays in the box: pass.
- Real key back, server restarted, "Try again" on the same page → "You have 10 days of sick leave
  left for 2026…", "Source: Your leave balances" (9.2 s, first call on a cold server): pass.
- Key `wrong`: L1 → the same message after 2.0 s; the server log has exactly one line
  "assistant unavailable: auth retries: 0" and no question text: pass.
- Sample data reloaded with `npm run db:seed` (exit 0, 13.7 s): done.
- Temporary `throw new Error("check")` after the guard call: the page shows "We can't load the HR
  assistant." and "Try again", not "Something went wrong"; the throw was removed and `git status`
  shows the file unchanged: pass.
- Screen reader: no reader was run. The reply list sits inside an `aria-live="polite"` region that
  is always on the page (`components/assistant/ask-panel.tsx:107`), so a reader announces new
  replies; keyboard order was checked by the builder: pass (by inspection).
- Optional policy-text change (US2-10): not run; it is optional and writes to the shared database.

All of T023 to T027 now pass.
