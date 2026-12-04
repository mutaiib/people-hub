---
name: "speckit-implement"
description: "Execute the implementation plan by processing and executing all tasks in the Tasks section of plan.md"
argument-hint: "Optional implementation guidance or task filter"
compatibility: "Requires spec-kit project structure with .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: "templates/commands/implement.md"
user-invocable: true
disable-model-invocation: false
model: sonnet
---


## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Pre-Execution Checks

**Check for extension hooks (before implementation)**:
- Check if `.specify/extensions.yml` exists in the project root.
- If it exists, read it and look for entries under the `hooks.before_implement` key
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

1. Run `.specify/scripts/bash/check-prerequisites.sh --json` from repo root and parse FEATURE_DIR and AVAILABLE_DOCS list. Then check that `FEATURE_DIR/plan.md` has a `## Tasks` section with tasks in it (or that `FEATURE_DIR/tasks.md` exists); if neither does, stop and say to run `/speckit-tasks`. All paths must be absolute. For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

2. **Check checklists status** (if FEATURE_DIR/checklists/ exists):
   - Scan all checklist files in the checklists/ directory
   - For each checklist, count:
     - Total items: All lines matching `- [ ]` or `- [X]` or `- [x]`
     - Completed items: Lines matching `- [X]` or `- [x]`
     - Incomplete items: Lines matching `- [ ]`
   - Create a status table:

     ```text
     | Checklist | Total | Completed | Incomplete | Status |
     |-----------|-------|-----------|------------|--------|
     | ux.md     | 12    | 12        | 0          | ✓ PASS |
     | test.md   | 8     | 5         | 3          | ✗ FAIL |
     | security.md | 6   | 6         | 0          | ✓ PASS |
     ```

   - Calculate overall status:
     - **PASS**: All checklists have 0 incomplete items
     - **FAIL**: One or more checklists have incomplete items

   - **If any checklist is incomplete**:
     - Display the table with incomplete item counts
     - **STOP** and ask: "Some checklists are incomplete. Do you want to proceed with implementation anyway? (yes/no)"
     - Wait for user response before continuing
     - If user says "no" or "wait" or "stop", halt execution
     - If user says "yes" or "proceed" or "continue", proceed to step 3

   - **If all checklists are complete**:
     - Display the table showing all checklists passed
     - Automatically proceed to step 3

3. Load and analyze the implementation context:
   - **REQUIRED**: Read plan.md. It holds the plan (decisions, data changes, files, checks,
     parallel work) and, in its `## Tasks` section, the task list
   - **REQUIRED**: Read spec.md for the stories, acceptance checks and rules
   - **IF EXISTS**: Read contracts/ for rule code and AI tools
   - **Where the task list is**: the `## Tasks` section of plan.md. A module that has a
     `tasks.md` file keeps its task list there, with `data-model.md`, `research.md` and
     `quickstart.md` beside it; read those instead

4. **Project Setup Verification**:
   - **REQUIRED**: Create/verify ignore files based on actual project setup:

   **Detection & Creation Logic**:
   - Check if the following command succeeds to determine if the repository is a git repo (create/verify .gitignore if so):

     ```sh
     git rev-parse --git-dir 2>/dev/null
     ```

   - Check if Dockerfile* exists or Docker in plan.md → create/verify .dockerignore
   - Check if .eslintrc* exists → create/verify .eslintignore
   - Check if eslint.config.* exists → ensure the config's `ignores` entries cover required patterns
   - Check if .prettierrc* exists → create/verify .prettierignore
   - Check if .npmrc or package.json exists → create/verify .npmignore (if publishing)
   - Check if terraform files (*.tf) exist → create/verify .terraformignore
   - Check if .helmignore needed (helm charts present) → create/verify .helmignore

   **If ignore file already exists**: Verify it contains essential patterns, append missing critical patterns only
   **If ignore file missing**: Create with full pattern set for detected technology

   **Common Patterns by Technology** (from plan.md tech stack):
   - **Node.js/JavaScript/TypeScript**: `node_modules/`, `dist/`, `build/`, `*.log`, `.env*`
   - **Python**: `__pycache__/`, `*.pyc`, `.venv/`, `venv/`, `dist/`, `*.egg-info/`
   - **Java**: `target/`, `*.class`, `*.jar`, `.gradle/`, `build/`
   - **C#/.NET**: `bin/`, `obj/`, `*.user`, `*.suo`, `packages/`
   - **Go**: `*.exe`, `*.test`, `vendor/`, `*.out`
   - **Ruby**: `.bundle/`, `log/`, `tmp/`, `*.gem`, `vendor/bundle/`
   - **PHP**: `vendor/`, `*.log`, `*.cache`, `*.env`
   - **Rust**: `target/`, `debug/`, `release/`, `*.rs.bk`, `*.rlib`, `*.prof*`, `.idea/`, `*.log`, `.env*`
   - **Kotlin**: `build/`, `out/`, `.gradle/`, `.idea/`, `*.class`, `*.jar`, `*.iml`, `*.log`, `.env*`
   - **C++**: `build/`, `bin/`, `obj/`, `out/`, `*.o`, `*.so`, `*.a`, `*.exe`, `*.dll`, `.idea/`, `*.log`, `.env*`
   - **C**: `build/`, `bin/`, `obj/`, `out/`, `*.o`, `*.a`, `*.so`, `*.exe`, `*.dll`, `autom4te.cache/`, `config.status`, `config.log`, `.idea/`, `*.log`, `.env*`
   - **Swift**: `.build/`, `DerivedData/`, `*.swiftpm/`, `Packages/`
   - **R**: `.Rproj.user/`, `.Rhistory`, `.RData`, `.Ruserdata`, `*.Rproj`, `packrat/`, `renv/`
   - **Universal**: `.DS_Store`, `Thumbs.db`, `*.tmp`, `*.swp`, `.vscode/`, `.idea/`

   **Tool-Specific Patterns**:
   - **Docker**: `node_modules/`, `.git/`, `Dockerfile*`, `.dockerignore`, `*.log*`, `.env*`, `coverage/`
   - **ESLint**: `node_modules/`, `dist/`, `build/`, `coverage/`, `*.min.js`
   - **Prettier**: `node_modules/`, `dist/`, `build/`, `coverage/`, `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`
   - **Terraform**: `.terraform/`, `*.tfstate*`, `*.tfvars`, `.terraform.lock.hcl`
   - **Kubernetes/k8s**: `*.secret.yaml`, `secrets/`, `.kube/`, `kubeconfig*`, `*.key`, `*.crt`

5. Parse the task list and extract:
   - **Task groups**: Setup, one per story, Finish
   - **Task dependencies**: Sequential vs parallel execution rules
   - **Task details**: ID, description, file paths, parallel markers [P], rule markers [Rule]
   - **Execution flow**: Order and dependency requirements

6. Execute implementation following the task plan:
   - **One agent carries the module**: do the tasks yourself, in order, from the first to the
     tested code. Hand work to another agent only for the two cases below.
   - **Group by group**: finish Setup, then each story, then Finish
   - **Respect dependencies**: run sequential tasks in order
   - **Tests first for rule code**: do a rule's test task before its code task, and see the tests
     fail first
   - **Same file, one at a time**: tasks that touch the same file run one after another
   - **Check each group**: run its tests, and open its screens, before the next group
   - **Parallel by default**: where the plan's "Parallel work" names independent stories or
     screens, and the coordinator has given you them to split, start one subagent per part.
       - Give each its own git worktree (`isolation: "worktree"`), on a branch
         `feature/NNN-short-name-part` cut from the module's branch.
       - Tell each its task IDs and their exact text, the files it owns, and to read `AGENTS.md`,
         `.delivery/roles/_common.md`, spec.md and plan.md.
       - Each one builds, tests, does its browser check, and leaves git history alone.
       - Report the branches to the coordinator. The coordinator merges them.
     `[P]` tasks inside one part can also run together.
   - **`[Rule]` tasks run on a strong model (project rule, see `AGENTS.md` → Models)**: This skill
     runs on Sonnet. Do a `[Rule]` task yourself only if you are on Opus or Fable. Otherwise hand
     it to a subagent with model `opus`. Send related `[Rule]` tasks together, for example a
     rule's failing tests and then its code. Tell the subagent:
       - The task IDs and their exact text from the task list.
       - To read `AGENTS.md`, `.specify/memory/constitution.md`, and this module's spec.md,
         plan.md and contracts/.
       - To write the tests first, run them, and show they fail before writing the code
         (Principle III).
       - To touch only the files those tasks name, and to report which files changed and the
         test output.
       - To review its own rule code against the contract before it reports.
     Wait for it to finish. Check its test output yourself, mark the tasks [X], then go on.
     Keep every later change to a `[Rule]` task's code on Opus or Fable: send a fix back to an
     Opus subagent.
   - **Missing `[Rule]` tag**: If a task without the tag clearly fits the `[Rule]` list in
     `AGENTS.md`, treat it as `[Rule]` and say so in your progress report.
   - **Decide small questions in place**: when a task leaves a small choice open, choose, add
     one line to `delivery/log.md` (date, task ID, the choice, why), and go on. Stop and ask the
     coordinator only when the choice changes what users see or what a rule allows, or adds a
     package, table, column or route the plan does not name.
   - **Secrets**: never print a secret or copy one into your output. Pass values through shell
     variables. Mask page snapshots.

7. Implementation execution rules:
   - **Setup first**: migrations, settings and shared files
   - **Rule code**: tests, then code, on a strong model
   - **Screens**: build with Astryx components; give each data screen its loading, empty, error
     and "no results" states
   - **Browser check**: open each new screen as each role that uses it; save screenshots in
     `delivery/shots/`
   - **AI modules**: run the small eval set before and after any change to a prompt, a model or
     a tool; save the result in `delivery/evals/`

8. Progress tracking and error handling:
   - Report progress after each completed task
   - Halt execution if any non-parallel task fails
   - For parallel tasks [P], continue with successful tasks, report failed ones
   - Provide clear error messages with context for debugging
   - Suggest next steps if implementation cannot proceed
   - **IMPORTANT** For completed tasks, make sure to mark the task off as [X] in the task list.

9. Completion validation:
   - Verify all required tasks are completed
   - Check that implemented features match the original specification
   - Validate that tests pass and coverage meets requirements
   - Confirm the implementation follows the technical plan
   - Report final status with summary of completed work

Note: This command assumes a complete task list exists in the `## Tasks` section of plan.md. If tasks are incomplete or missing, suggest running `/speckit-tasks` first to write the task list.

10. **Check for extension hooks**: After completion validation, check if `.specify/extensions.yml` exists in the project root.
    - If it exists, read it and look for entries under the `hooks.after_implement` key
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
