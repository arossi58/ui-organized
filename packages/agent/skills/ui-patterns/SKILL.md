---
name: ui-patterns
description: Interaction patterns such as forms, navigation, search, filters, tables, empty, loading and error states, onboarding, checkout and destructive actions. Use for flows and UX problems.
---

# Patterns

Start from the job: who is here, what are they trying to finish, and what do they
already know? Then read only the reference that matches.

| Working on | Read |
| --- | --- |
| Fields, validation, wizards, sign-in, settings, checkout | [references/forms.md](references/forms.md) |
| App structure, menus, tabs, breadcrumbs, search, command menu | [references/navigation.md](references/navigation.md) |
| Tables, lists, filters, bulk actions, detail pages, dashboards | [references/data.md](references/data.md) |
| Loading, empty, error, success, undo, notifications, permissions | [references/feedback.md](references/feedback.md) |
| First run, AI chat, collaboration, offline, long jobs | [references/flows.md](references/flows.md) |
| A whole app, or a flow with several people in it | [references/whole-app.md](references/whole-app.md), before anything else |
| Health, money, safety, access, or records others rely on | [references/high-stakes.md](references/high-stakes.md) |

## True of all of them

- **One main action per view.** Everything else is visibly quieter.
- **Show where they are** and how to leave without losing work.
- **Respond within 100ms**, even if only to show the press landed.
- **Prefer undo to "Are you sure?"** Confirm only what can't be undone.
- **Never lose input.** Not on an error, a refresh, a session timeout or a stray click.
- **Recognition over recall.** Show options, recent items and examples.
- **Match what the product already does.** Find two similar screens first. A better
  pattern used once is a worse product. If the existing pattern is wrong,
  recommend changing it everywhere.
- **Reveal complexity when it's needed.** Good defaults first, advanced options one step away.
- **Put the action near its object**, and its result near the action. Offer each action once per screen.
- **Finish the job.** For everything you show, ask what the person would do next, and put it there: a queue can be
  joined, a taken slot offers the next free one, a finished item can be found again.
- **Ask only for what this step can't do without.** Let them save with the rest unfilled, and say what's still missing.

## Fixing a flow

1. Write the steps as they are now, one line each, including every wait and error.
2. Mark each step: needed, could be a default, could come later, could go.
3. Find where people stop: a decision without enough information, a request too
   early, an error with no way out.
4. Remove first, then reorder, then restyle.
