VERDICT: PASS

# Batch 01 (with 02) review: 005-assistant T002, T003, T005 to T012 (T001 open)

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/005-assistant`, on top of `e29b1e4`. I reviewed the
uncommitted changes only:
- `lib/types.ts`, `lib/domain/permissions.ts` and its test;
- `lib/domain/assistant.ts` and its test;
- `lib/assistant/limit.ts` and its test;
- `lib/data/assistant.ts` and its test;
- `components/assistant/text.ts` and its test;
- `tests/target-source.test.ts`;
- `lib/config.ts`, `.env.example` and `render.yaml`;
- the ticks in `tasks.md`.

I read them against `contracts/permissions.md`, `contracts/assistant.md` §1, §2 and §4,
`contracts/routes.md`, `spec.md` and the builder report. I did not read the rest of
`specs/005-assistant/delivery/`, `.delivery/` or `.env*.local`. I changed no code.

## What I ran myself

| Check | Result |
|---|---|
| T006 red: HEAD plus the new `types.ts` and `permissions.test.ts`, in a separate worktree (removed afterwards) | **27 failed**, 641 passed. These are the 27 "yes" rows of the three new actions. Every 001 to 004 row passed, and 001's completeness test passed |
| T007 green: the same, plus the new `permissions.ts` | 668 passed |
| All the new and changed tests together, in the worktree, with `OPENAI_API_KEY` empty | 1472 passed |
| 10 mutations, one at a time, in that worktree (table below) | **Every one was caught** |
| `npm test` | 51 files pass, 1 skipped. 2091 tests pass |
| `npm run lint` | exit 0 |
| `npm run build`, `db:check` | Not re-run by me. The builder reports both pass |

For T008, T011 and T005/T010, the builder's red runs fail against stubs that throw "not built".
T011's refusal tests expect the guard's own error, so a stub can't pass them. My mutations show
the finished tests bite:

| # | Mutation | Tests failing |
|---|---|---|
| M1 | `checkQuestion` counts code units, not characters (emoji) | 1 |
| M2 | An `answer` with nothing read stays an answer (rule 2 broken) | 1 |
| M3 | A fixed kind keeps the AI's text (rule 3 broken) | 1 |
| M4 | `sourceKeys` keeps the input order, not `SOURCE_ORDER` | 2 |
| M5 | The limiter keeps a time exactly `windowMs` old | 4 |
| M6 | The limiter records a refused take | 1 |
| M7 | `listPolicyDocuments` also accepts an `assistant.read_holidays` grant | 1 |
| M8 | The year written into the SQL text, not as a parameter | 1 |
| M9 | `holiday_date` read without `::text` | 1 |
| M10 | The three new actions answer yes for any target kind | 9 |

## Permission rows and `can()` (T006, T007)

- `ACTIONS` gains `assistant.ask`, `assistant.read_policy` and `assistant.read_holidays`, in that
  order, right after `home.view_company` and before `activity_log.view`. That makes 27. Nothing
  else in `lib/types.ts` changed.
- `can()` has one case for the three: `return target.kind === "none"`, for every role. It sits
  after 004's rules, so the order of checks (Exited, then unknown action, then the rule) is kept.
  No other rule changed.
- The test rows cover every role with target `none`, an `onboarding` user, an Exited user of each
  role, and the `employee` target. The named `leave.view` self and `section.view` `assistant`
  cases are there too.

## The reply rules (T008, T009): `lib/domain/assistant.ts`

The types and constants are exactly §1's. The file is pure: no imports at all, no clock and no
`fetch`.
- **`checkQuestion`**: a value that is not a string, or is blank after `trim`, gives `empty`.
  The length is counted with `Array.from`, and more than 500 gives `too_long`.
- **`parseFinal`**:
  - `JSON.parse` runs inside a try;
  - the result must be an object, not an array or null, with a known `kind`;
  - an `answer` is trimmed, and an empty one gives null;
  - **every other kind's text is dropped there**, returned as `""`.
- **`sourceKeys`** filters `SOURCE_ORDER`, so the keys come out distinct and in order.
- **`buildReply`**:
  - rule 1: an answer with sources stays an answer;
  - rule 2: an answer with nothing read becomes `not_in_sources`;
  - rule 3: any other kind becomes `{ kind: "fixed", key }`, whatever was read, and holds no AI
    text.

Every required case of §1 is in the test.

## The two reads (T011, T012): `lib/data/assistant.ts`

- The file starts with `import "server-only"` and imports the client as `./db`.
- **`listPolicyDocuments(grant)`** calls `assertGrant(grant, "assistant.read_policy")` first. It
  runs one query, `select title, body from policy_documents order by title`, and returns
  `{ title, text }`.
- **`listHolidaysOfYear(grant, year)`** calls `assertGrant(grant, "assistant.read_holidays")`
  first. Its one query is `holiday_date::text as date, name … where extract(year from
  holiday_date)::text = ${String(year)} order by holiday_date`. That is exactly `listHolidays`'s
  two forms, with the year as a parameter and no id returned.
- Neither opens a transaction (the test checks `fake.transactions` is empty). Neither takes or
  returns anything about a person.

**Real grants in the tests.**
- Every grant comes from `authorize()`, with the session and the employee lookup mocked as in
  `people.test.ts`.
- The wrong-action cases use real grants for `assistant.read_holidays`, `leave.view` and
  `section.view` (and `assistant.read_policy` for the holiday read).
- The only two casts (lines 188 and 193) are the forged grant and the copy, which must throw
  before any query.

## `tests/target-source.test.ts` covers the new code

- `lib/data/assistant.ts` is added to `PER_PERSON_FILES`, in the task that creates it, so the list
  never names a missing file.
- `userId` and `email` are added to `ID_PARAMETERS`, with four scanner self-tests (plain and
  destructured, in all three forms). The report shows those tests failing first. The per-person
  files of phases 2 to 4 stay green.
- A new block reads every non-test `.ts` file under `lib/assistant/`, if the folder exists. It
  fails on an exported function that takes `employeeId`, `managerId`, `taskId`, `requestId`,
  `userId` or `email`, with the one named exception, `tryTake` in `limit.ts`. The temporary
  `zz-bad.ts` proof failed naming the file, and the file is gone.
- T018 adds the five must-exist names, as the contract says.

## The limiter (T010)

`lib/assistant/limit.ts`:
- starts with `server-only`;
- reads no clock and no data (`nowMs` is passed in);
- drops times at or before `nowMs - windowMs`, and removes an empty user;
- refuses at `max` without recording the refusal;
- exports `questionLimiter` with `{ max: 20, windowMs: 3_600_000 }`.

All seven required cases are tested.

## Screen text (T005)

I checked every string in `components/assistant/text.ts` against `contracts/routes.md` and
`spec.md`, whitespace-normalised. That is 32 strings: the heading, intro, second line, box label,
hint, the button texts, the examples, the headings, the six fixed replies, the two added Manager
and HR sentences, the two question errors, `limited`, `unavailable` and `no_access`. **All are
word for word.**
- The added sentence follows after one space, only for `other_people` and `cannot_change`, and
  only when the role is not `employee`.
- `sourceLine` gives "Source: X" for one source and "Sources: X, Y" for more.
- "Try again" is re-exported from `COMMON_TEXT`.
- The file imports only the types from `lib/domain/assistant.ts`. It imports nothing from
  `lib/data`, `lib/auth` or `lib/assistant`.

## The key: its name only, never its value

- `lib/config.ts` adds `getAssistantKey()`, which returns `process.env.OPENAI_API_KEY || null`.
  It is not part of `Config` or `getConfig()`, and it has no `NEXT_PUBLIC_` prefix. The
  `no-public-env` test is green.
- `.env.example` has the comment and `OPENAI_API_KEY=` with **no value**. `render.yaml` has
  `- key: OPENAI_API_KEY` with `sync: false`, so it holds no value.
- I searched the diff, every new file and the builder report for anything shaped like an OpenAI
  key (`sk-` followed by 10 or more characters). **Nothing was found.** The name appears only in
  those three places.

## No AI package, no network

- `package.json` lists none of `openai`, `@anthropic-ai/sdk`, `ai`, `@ai-sdk/*`, `@langchain/*`
  or `zod`. I checked this too.
- No new file holds `fetch(` or a URL.
- The builder reports Node 22.23.1, and `fetch` and `AbortSignal.timeout` both exist (T002).
- No call was made to OpenAI.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | LOW (builder Q2, for the planner) | `parseFinal`; `contracts/assistant.md` §1 | The contract says both "a `text` that is a string" and "for the other kinds `text` may be anything". As built, `text` must be a string for every kind. A fixed reply with no `text`, or a non-string `text`, gives null, which §7 turns into "unavailable" instead of the fixed reply. This is safe, since no AI text can leak, but it may cost a correct fixed reply if the model leaves `text` out | The planner chooses, before T019 (the prompt and the loop). If fixed kinds may have any `text`, it is a one-condition change plus one test, done on Opus |
| F2 | LOW (process) | T001 (builder report) | T001 says to check `.env.local` with `test -f` and never open it. The builder also ran `grep -q` on it to see that the name is set. Nothing was printed and no value was read into the report, but `grep` does read the file | Accept, and note it for the next batch: use `test -f` only. Whether the key is set is the coordinator's T004 line |
| F3 | LOW (process) | T001 | `npm run db:seed` was not run, so T001 stays open (builder Q1). Every other T001 check passed. Nothing in this batch needs the database | The coordinator says when and who, then ticks T001 |
| F4 | NIT | `tests/target-source.test.ts` | The `tryTake` exception may never fire: `tryTake` is a method of the object `createLimiter` returns, not an exported function, so the scanner probably never sees it. It is harmless, and the contract asks for it by name | None needed |
| F5 | NIT | `components/assistant/text.ts` | `noAccessText` types "You don't have access to this" again, as `leave`, `people` and `onboarding` text files each do. These are the same words | None needed, or one shared constant in a later tidy-up |

## Note for the coordinator

The ticked tasks are sound and ready to commit. T001 waits on your seed ruling. T004 (the key in
`.env.local` and Render) is yours, and no agent should see the value. Settle F1 before the loop is
built.
