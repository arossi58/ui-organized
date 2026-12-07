---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`ComparisonTable`: a heading over a table of what each plan includes, a column a plan and a row a feature.

- **`plans`** are `{ id, name, description?, badge?, action?, highlighted? }`. Each name heads its column; the descriptions and the buttons have rows of their own under the names, so the buttons line up. One `highlighted` plan has its column tinted from its name to its last value, and its button is primary; the rest are secondary, or as `action.intent` says.
- **`groups`** are `{ id, title?, features }`, and each feature is `{ id, label, description?, values }`, its `values` keyed by plan id. `true` draws a check and `false` (or no value) a dash, each hidden from screen readers and read as `includedLabel` ("Included") or `excludedLabel` ("Not included"). Any other value, such as "90 days", is shown as it is. A titled group's name heads its rows.
- **It is a real table**: a caption (the `title`, or `caption`), `th[scope=col]` for the plans and `th[scope=row]` for the features, so a screen reader reads every value with both.
- **When the plans don't fit**, the table scrolls sideways in a group a keyboard can focus and scroll, named by the caption or by `label`, with the features held at the start. A group rather than a region: the section is already a region of the same name.
- **`align`** centres the heading (the default) or starts it at the edge, and **`footer`** holds anything under the table.
- blocks-core adds `blockComparisonStyles`, `comparisonValue` and `styles/comparison.css`. Its token contract gains `--color-interactive-focus`, which core already supplies.
