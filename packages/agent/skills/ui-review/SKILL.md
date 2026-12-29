---
name: ui-review
description: Review UI in code, a running page, a screenshot or Figma, and recommend or make fixes. Use for "review this", "what's wrong here", design QA, or cleaning up UI before a release.
argument-hint: "[path, URL or figma link]"
---

# Review

## 1. Measure

```
{{design}} audit <path>          one area
{{design}} audit --changed       what this branch touched
{{design}} audit --rule <id>     every case of one rule (add --limit 50)
```

Findings are grouped by rule and worst first, and each names the skill that explains the fix. The script reads
source, not rendered pages. It's precise about values and markup, and knows nothing about whether the
design works. Glance at a finding's line before reporting it, since context can excuse it.

## 2. Look

If a page can run, open it:

```
{{design}} look http://localhost:3000/orders     or a built .html file
```

It uses the Chrome already installed, at 320, 375 and 1280 in each mode. It measures contrast against the
pixels really behind the text, presses Tab, reads computed names and finds what doesn't fit, then saves
pictures. **Open the pictures.** Behind a sign-in, use the browser tools you have. For a native app, use a
simulator: light and dark, the largest text size, and the screen reader's order.
A page that needs an API can run on a temporary stand-in. Remove it afterwards.
When you'll be changing how it looks, keep the first pictures with `--shots before`. Afterwards, `--shots after --compare before`
marks every place that changed, so you can show what's better and catch what you didn't mean to touch.
In Figma, take a screenshot of the frame. Then ask, in this order:

1. **Purpose.** In five seconds, is it clear what this is and what to do next?
2. **Task.** What stops, slows or confuses someone finishing it?
3. **States.** What happens with nothing, an error, a slow network, far too much?
4. **Hierarchy.** Is the most important thing the most visible? What competes with it?
5. **Consistency.** Does it match the rest of the product and its system?
6. **Access.** Who can't use it?
7. **Words.** Would a new user understand every label?
8. **Polish.** Alignment, spacing, truncation, icon style.

For a critique of a whole flow or product, use [references/heuristics.md](references/heuristics.md).

## 3. Judge

| Severity | Means |
| --- | --- |
| **High** | Someone can't finish, loses work or is excluded |
| **Medium** | Slower, confusing or visibly off the system |
| **Low** | Polish |

- Report what you can point at: a line, an element, a step. "Feels cluttered" isn't a finding. "Three buttons
  share the primary style, so none leads" is.
- Try to prove each one wrong before reporting it. Open the line again: is it reached, does something else handle it, was it on
  purpose? Drop what you can't defend. Three sure findings beat ten possible ones.
- Merge repeats into one finding with a count and its shared cause.
- Say when something is a preference. Leave out what you can't justify.
- Up to about ten findings. Past that, group them and offer the rest.
- Name what works if a rewrite might lose it.

## 4. Recommend

Each finding gets the problem, who it affects, and a fix specific enough to do:

> **High: keyboard users can't open a row.** `OrdersTable.tsx:88` puts the click on a `tr`. Make the order number a link to
> the order, and keep the row click as a bonus.

Start with a one-sentence verdict. End with the order you'd fix things in, and why.

## 5. Fix, if asked

"Review" means report. "Fix", "clean up" or "improve" means edit.

1. Work a rule at a time, highest first. Load the skill it names when the message isn't enough.
2. Fix shared causes before single cases.
3. Keep behaviour the same unless the finding is about behaviour.
4. Re-run the audit on what you touched, plus the project's lint, types and tests. Report before and after counts.
5. Leave intentional exceptions in place with `design-ignore <rule>: reason` in a comment, only if the user agrees.

When it works and only needs finishing, use [references/polish.md](references/polish.md).

If someone else will do the work, write each fix so they need nothing from this conversation: the problem and its evidence,
the decision, files and the component or token to reuse, what must stay, how to check it, and when to stop and ask.

If the same finding shows up in three or more places, finish with `ui-learn`.

To stop problems returning, `{{design}} audit --changed --fail-on high` works in CI or a pre-commit hook.
