---
name: ui-learn
description: Find recurring design mistakes in a codebase and turn them into rules for future agents and developers. Use after repeated fixes or corrections, or to write design guidance.
---

# Learn

A rule is worth writing when it stops something that keeps happening. Every rule costs attention
in later sessions, so a few good ones beat a long list.

## 1. Gather

```
{{design}} learn
```

It counts what recurs and sorts it into three kinds:

- **Rules**: a clear mistake, made often. Ready to write, with this project's own replacements.
- **Gaps**: the system is missing something, such as a colour used 14 times with no token. A rule won't
  help. Recommend adding it.
- **Decisions**: two dialogs, twelve breakpoints, "Sign in" and "Log in". Someone has to choose first.
  Recommend one, with the reason and the counts.

The script sees code only. Add what you saw:

- Something the user corrected, or had to say twice.
- A fix you made three or more times.
- A convention you had to work out from existing screens because nobody wrote it down.
- Notes in your memory that have now come up again.

## 2. Judge

Keep a candidate only if all of these are true:

- It will come up again.
- A capable agent would get it wrong without being told. "Write clean code" fails this.
- Someone can check whether it was followed.
- No existing rule covers it. Read the rules the profile lists. If one exists and is still broken, sharpen
  it, or move it to a lint rule or CI check, rather than repeating it.
- It's really a rule here, not one screen's exception.

## 3. Propose

Show the user up to five, most valuable first, each with the wording, the evidence and what it prevents.
Ask which to write. **Never write rules without a yes.** They change how every later session behaves.

## 4. Write

```
{{design}} learn --write raw-color,native-control
```

This writes one file per rule to `.claude/rules/`, limited to the folders where the problem occurs, so it loads only
when a matching file is open. Projects without `.claude/` get a marked section in `AGENTS.md`.

For a rule of your own, use the same place and shape:

```markdown
---
paths:
  - "src/features/**/*.tsx"
---

# Dialogs

- Use `ConfirmDialog` for anything destructive, not `Dialog`.
- Put the object's name in the title: "Delete Q3 report?".

Two dialogs were in use, and only ConfirmDialog returns focus correctly.
```

- Say what to do, then what not to. Name real files, components and tokens.
- One subject per file, under 15 lines. Give the reason in a sentence, so an agent can judge the edge cases.
- Prefer a check to a rule when a machine can do it: `{{design}} audit --changed --fail-on high` in CI (`medium`
  covers hardcoded colours too), a lint rule, or a type that makes the mistake impossible.

## 5. Look after them

When `learn` lists something as "already a rule, still being broken", the rule isn't working. Find out why: too vague,
wrong paths, or the right way is harder than the wrong way. Remove rules that no longer catch anything.
