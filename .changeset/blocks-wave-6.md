---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
"@ui-organized/svelte-blocks": minor
"@ui-organized/vue-blocks": minor
"@ui-organized/angular-blocks": minor
---

Seven new app blocks for collaboration and planning, in React, Svelte, Vue and Angular: ActivityFeed, CommentThread, ChatPanel, KanbanBoard, TodoList, EventCalendar and OnboardingChecklist.

- **ActivityFeed:** what happened, as a feed or a timeline, grouped by day, with unread items and mark all read.
- **CommentThread:** comments with one level of replies, a composer, a reply composer per comment, and delete.
- **ChatPanel:** conversations beside a thread, or the thread alone, with suggestions, a typing marker and a composer that can stop a streamed reply.
- **KanbanBoard:** columns of cards, moved by a "Move to" menu from the keyboard or by dragging, with work-in-progress limits. `kanbanMove` applies a move to the caller's columns.
- **TodoList:** add, check, filter, remove and clear completed tasks.
- **EventCalendar:** month, week, day and agenda views of the caller's events, with overlapping events laid out side by side.
- **OnboardingChecklist:** setup tasks with progress, one open at a time, collapsible and dismissible.

No block stores, sends or schedules anything: every change is reported through a callback, and every date and time is formatted by the caller.

The blocks' token contract grew from 73 to 80, all tokens the library already defines: caption type, inverse content, the ghost interaction states and a radius.
