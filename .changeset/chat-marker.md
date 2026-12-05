---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Marker, a line in a conversation that isn't a message: a date that splits the log, an event such as a status change, or a state such as someone typing.

- `variant` is `default` (plain text), `border` (the text in an outlined pill) or `separator` (the text between two rules, for a date). A separator is not `role="separator"`, so its text is read.
- `align` is `center` (the default) for events and dates, or `start` or `end` for one side's state.
- `icon` goes before the text. It's decorative.
- `live` makes it `role="status"`, to announce changes to its text. Leave it off inside a `role="log"`, which already announces what's added.
- `pending` shimmers the text in the reading direction while the state lasts. With reduced motion it's plain text.
- Angular: `<div uioMarker>`.
