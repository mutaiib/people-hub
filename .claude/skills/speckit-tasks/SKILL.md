---
name: "speckit-tasks"
description: "Generate an actionable, dependency-ordered task list in the Tasks section of the feature's plan.md."
argument-hint: "Optional task generation constraints"
compatibility: "Requires spec-kit project structure with .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: "templates/commands/tasks.md"
user-invocable: true
disable-model-invocation: false
model: fable
---


## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Pre-Execution Checks

**Check for extension hooks (before tasks generation)**:
- Check if `.specify/extensions.yml` exists in the project root.
- If it exists, read it and look for entries under the `hooks.before_tasks` key
- If the YAML cannot be parsed or is invalid, skip hook checking silently and continue normally
- Filter out hooks where `enabled` is explicitly `false`. Treat hooks without an `enabled` field as enabled by default.
- For each remaining hook, do **not** attempt to interpret or evaluate hook `condition` expressions:
  - If the hook has no `condition` field, or it is null/empty, treat the hook as executable
  - If the hook defines a non-empty `condition`, skip the hook and leave condition evaluation to the HookExecutor implementation
- When constructing slash commands from hook command names, replace dots (`.`) with hyphens (`-`). For example, `speckit.git.commit` → `/speckit-git-commit`.
- For each executable hook, output the following based on its `optional` flag:
  - **Optional hook** (`optional: true`):
    ```
    ## Extension Hooks

    **Optional Pre-Hook**: {extension}
    Command: `/{command}`
    Description: {description}

    Prompt: {prompt}
    To execute: `/{command}`
    ```
  - **Mandatory hook** (`optional: false`):
    ```
    ## Extension Hooks

    **Automatic Pre-Hook**: {extension}
    Executing: `/{command}`
    EXECUTE_COMMAND: {command}
    
    Wait for the result of the hook command before proceeding to the Outline.
    ```
- If no hooks are registered or `.specify/extensions.yml` does not exist, skip silently

## Outline

1. **Setup**: Run `.specify/scripts/bash/setup-tasks.sh --json` from repo root and parse FEATURE_DIR, TASKS_TEMPLATE, and AVAILABLE_DOCS list. `FEATURE_DIR` and `TASKS_TEMPLATE` must be absolute paths when provided. `AVAILABLE_DOCS` is a list of document names/relative paths available under `FEATURE_DIR` (for example `research.md` or `contracts/`). For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

2. **Load the module's documents**: Read from FEATURE_DIR:
   - **Required**: plan.md (decisions, data changes, files, checks, parallel work), spec.md (user
     stories with priorities, acceptance checks, rules)
   - **If present**: contracts/ (rule code and AI tools)

3. **Work out the tasks**:
   - One group per user story, in priority order, plus Setup and Finish
   - Map each rule, contract, data change and file in the plan to the story that needs it
   - Rule code: a task for the failing tests, then a task for the code
   - Screens: a build task, then a browser check with screenshots
   - Mark what can run side by side, following the plan's "Parallel work"
   - Check that every acceptance check and every rule in the spec has a task

4. **Write the Tasks section of plan.md**: The task list lives in the plan file. Replace the
   `## Tasks` section at the end of `FEATURE_DIR/plan.md` (add it if it is missing). Use
   TASKS_TEMPLATE for its shape; if TASKS_TEMPLATE is empty, use
   `.specify/templates/tasks-template.md`. Leave the rest of plan.md as it is. Write:
   - Setup tasks
   - One group per story, with its "Done when" line
   - Finish tasks: plain-language pass, UI review, permission and log checks, evals for an AI
     module, the one review, and the release
   - The order and what runs in parallel
   - Every task in the checklist format below, with its file path

5. **Report**: Output the path to plan.md and a summary:
   - Total task count, and the count per story
   - The `[Rule]` tasks
   - What can run in parallel, and on which branches
   - Format check: every task has a checkbox, an ID, its labels and a file path

6. **Check for extension hooks**: After the Tasks section is written, check if `.specify/extensions.yml` exists in the project root.
   - If it exists, read it and look for entries under the `hooks.after_tasks` key
   - If the YAML cannot be parsed or is invalid, skip hook checking silently and continue normally
   - Filter out hooks where `enabled` is explicitly `false`. Treat hooks without an `enabled` field as enabled by default.
   - For each remaining hook, do **not** attempt to interpret or evaluate hook `condition` expressions:
     - If the hook has no `condition` field, or it is null/empty, treat the hook as executable
     - If the hook defines a non-empty `condition`, skip the hook and leave condition evaluation to the HookExecutor implementation
   - When constructing slash commands from hook command names, replace dots (`.`) with hyphens (`-`). For example, `speckit.git.commit` → `/speckit-git-commit`.
   - For each executable hook, output the following based on its `optional` flag:
     - **Optional hook** (`optional: true`):
       ```
       ## Extension Hooks

       **Optional Hook**: {extension}
       Command: `/{command}`
       Description: {description}

       Prompt: {prompt}
       To execute: `/{command}`
       ```
     - **Mandatory hook** (`optional: false`):
       ```
       ## Extension Hooks

       **Automatic Hook**: {extension}
       Executing: `/{command}`
       EXECUTE_COMMAND: {command}
       ```
   - If no hooks are registered or `.specify/extensions.yml` does not exist, skip silently

Context for task generation: $ARGUMENTS

The Tasks section should be immediately executable - each task must be specific enough that an LLM can complete it without additional context.

## Task Generation Rules

**CRITICAL**: Tasks MUST be organized by user story to enable independent implementation and testing.

**Tests first for rule code only**: Every `[Rule]` task gets a task for its failing tests before the task for its code (Principles II and III). Screens get a browser check task with screenshots. Add other test tasks only when the spec asks for them.

### Checklist Format (REQUIRED)

Every task MUST strictly follow this format:

```text
- [ ] [TaskID] [P?] [Rule?] [Story?] Description with file path
```

**Format Components**:

1. **Checkbox**: ALWAYS start with `- [ ]` (markdown checkbox)
2. **Task ID**: Sequential number (T001, T002, T003...) in execution order
3. **[P] marker**: Include ONLY if task is parallelizable (different files, no dependencies on incomplete tasks)
4. **[Rule] marker** (project rule, see `AGENTS.md` → Models): Include if the task writes or changes
   any of these, or their tests: `can()` or the server-side permission guard; how the server knows
   who is signed in; the domain rules module (working days, half days, overlaps, balances,
   reporting loops, exit rules, onboarding completion); a write that must happen in one transaction
   (approval with balance check, activity log row); the HR assistant's tools, what data they can
   reach, or the checks on its answers. `/speckit-implement` runs `[Rule]` tasks on Opus and
   everything else on Sonnet. When unsure, tag it. Keep `[Rule]` tasks small and focused, so
   ordinary work stays on Sonnet.
5. **[Story] label**: REQUIRED for story tasks only
   - Format: [US1], [US2], [US3], etc. (Story 1, Story 2, ... in spec.md)
   - Setup tasks: NO story label
   - Story tasks: MUST have story label
   - Finish tasks: NO story label
6. **Description**: Clear action with exact file path. Write it so a smaller model can do it
   without guessing: name the files, the function or component, and what "done" means (which test
   passes, or what the user sees).

**Examples**:

- ✅ CORRECT: `- [ ] T001 Create project structure per implementation plan`
- ✅ CORRECT: `- [ ] T005 [P] Implement authentication middleware in src/middleware/auth.py`
- ✅ CORRECT: `- [ ] T012 [P] [US1] Create User model in src/models/user.py`
- ✅ CORRECT: `- [ ] T014 [US1] Implement UserService in src/services/user_service.py`
- ✅ CORRECT: `- [ ] T020 [P] [Rule] [US2] Write failing tests for can() covering every §5 cell in src/domain/permissions.test.ts`
- ❌ WRONG: `- [ ] Create User model` (missing ID and Story label)
- ❌ WRONG: `T001 [US1] Create model` (missing checkbox)
- ❌ WRONG: `- [ ] [US1] Create User model` (missing Task ID)
- ❌ WRONG: `- [ ] T001 [US1] Create model` (missing file path)

### Task Organization

1. **From the stories (spec.md)**: each story gets its own group. Put everything the story needs
   in it: rule tests, rule code, data access, screens, the browser check.
2. **From the contracts**: each contract belongs to the story it serves. Its tests come before
   its code.
3. **From the data changes**: a change that several stories need goes in Setup. Others go in
   the earliest story that needs them.
4. **From "Parallel work" in the plan**: tasks for different agents touch different files.

### Groups

- **Setup**: what every story needs first
- **Stories** in priority order (P1, P2, P3...). Within a story: rule tests → rule code → data
  access → screens → browser check. Each story can be built, checked and shown on its own
- **Finish**: the checks, the one review and the release
