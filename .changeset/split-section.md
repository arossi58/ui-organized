---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`SplitSection`: a heading and its content beside a piece of media.

- **The text and media sit side by side** once the section is 45rem wide, and stack, text first, below that. `mediaPosition` puts the media after the text (`end`, the default), before it (`start`) or above it at every width (`top`). `align` lines the two columns up on their centres or their top edges.
- **The text comes first in the document** for `start` and `end`, so the heading leads for a screen reader too.
- **The section is named by its title**, unless you pass `aria-label` or `aria-labelledby`.
- **`actions` sit in a row under the description**, and `children` go under them: a checklist, an Accordion or a form.
- **Each column is a size container of its own**, so a Grid or the title inside lays out against the column.
