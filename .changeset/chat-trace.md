---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Trace and TraceStep, the steps an assistant took on its way to a reply.

- `Trace` is an ordered list. Each `TraceStep` has a `title`, an optional `description`, and a `status`: `pending` (an empty ring), `running` (a spinner, with the title shimmering), `done` (a check) or `error` (the error glyph). `icon` names the tool a done or pending step used.
- The glyph is decorative: the status is read after the title in words, `statusLabel` to translate it ("Pending", "Running", "Done" and "Failed" by default).
- A step with children is a Collapsible: its title is the trigger and the children are the panel. A running step opens on its own and closes again when it's done, until the reader opens or closes it themselves, after which their choice holds. `open`/`onOpenChange` (Svelte `bind:open`, Vue `v-model:open`, Angular `[(open)]`) control it, and `defaultOpen` starts it open.
- Angular: `<ol uioTrace>` and `<li uioTraceStep>`, with the details in an `<ng-template uioTraceStepDetails>`.
- Core: `traceStyles`, `traceStepStyles`, `TRACE_STEP_STATUS_LABELS` and `traceStepOpen`, the open-state rule all four libraries share.
