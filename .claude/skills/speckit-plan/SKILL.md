---
name: "speckit-plan"
description: "Execute the implementation planning workflow using the plan template to generate design artifacts."
argument-hint: "Optional guidance for the planning phase"
compatibility: "Requires spec-kit project structure with .specify/ directory"
metadata:
  author: "github-spec-kit"
  source: "templates/commands/plan.md"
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

**Check for extension hooks (before planning)**:
- Check if `.specify/extensions.yml` exists in the project root.
- If it exists, read it and look for entries under the `hooks.before_plan` key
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

1. **Setup**: Run `.specify/scripts/bash/setup-plan.sh --json` from repo root and parse JSON for FEATURE_SPEC, IMPL_PLAN, SPECS_DIR, BRANCH. For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

2. **Load context**: Read FEATURE_SPEC, `.specify/memory/constitution.md` and `AGENTS.md`. Load
   IMPL_PLAN (the plan template, already copied). For a module after Module 0, read Module 0's
   plan too: it holds the settled stack, database client settings, theme and layout.

3. **Fill the plan**: one file, `plan.md`, in the template's shape. Fill every section down to
   Complexity Tracking. Leave the Tasks section for `/speckit-tasks`.
   - Target time for the whole module
   - Summary and Technical context
   - Constitution Check, principles I to X (ERROR if a breach has no reason in Complexity Tracking)
   - Decisions, Data changes and Files (see Phases below)
   - Contracts: only for rule code and AI tools
   - How to check, and Parallel work
   - Update the agent context
   - Check the Constitution Check again after the design

4. **Stop and report**: Report the branch, the IMPL_PLAN path, any contract files, and the next
   step (`/speckit-tasks`).

5. **Check for extension hooks**: After reporting, check if `.specify/extensions.yml` exists in the project root.
   - If it exists, read it and look for entries under the `hooks.after_plan` key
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

## Phases

### Phase 0: Decisions

1. List what the Technical context leaves open: a choice of approach, a package, a setting.
2. Decide each one. Build on what Module 0 settled. Look up what you are unsure of.
3. Write each decision in the plan's **Decisions** section, one line: what was chosen, and why.
4. A question that changes what users see or what a rule allows goes back to the spec. Every
   other question is decided here.

**Output**: the Decisions section, with nothing left open.

### Phase 1: Design

1. **Data changes**: tables, columns, constraints and the migration file, from the spec's stories
   and rules. A new table needs a reason in Complexity Tracking.

2. **Files**: the real paths the module adds or changes, grouped by story.

3. **Contracts**, in `contracts/`, only for:
   - rule code: permissions and sign-in, domain rules, one-transaction writes;
   - AI tools: each tool, the data it can reach for the asker, and the checks on answers.

   Each contract says what goes in, what comes out, who may call it, and what it refuses. Screens
   and ordinary routes need no contract: the spec's stories and the plan's Files section cover
   them.

4. **How to check**: the rule tests, the browser check with screenshots for each role, the evals
   for an AI module, and one scripted live check per role.

5. **Parallel work**: the stories or screens that separate agents can build, each in its own
   worktree, and the files each one owns.

6. **Module 0 only**: plan the proofs the constitution asks for (Principle X): a stress test of
   the database client settings, a deploy to the real host with page speed measured there, the
   theme and layout system, sign-in and the permission check.

7. **Agent context update**:
   - Update the plan path between the `<!-- SPECKIT START -->` and `<!-- SPECKIT END -->` markers
     in `CLAUDE.md` to point to this module's plan file (the IMPL_PLAN path). Keep the rest of
     that paragraph.

**Output**: a complete `plan.md` except for Tasks, `contracts/*` where needed, and the updated
agent context file.

## Key rules

- Use absolute paths for filesystem operations; use project-relative paths for references in documentation and agent context files
- ERROR on gate failures or unresolved clarifications
- One plan file per module. Put decisions, data changes and checks in `plan.md` itself
