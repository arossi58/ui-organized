---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`Metrics`: a heading over a row of numbers, each a Stat.

- **`items`** are typed as Stat's own props: a `label` and `value`, and an optional `delta`, `trend`, `sentiment`, `trendLabel` and `description`. Values come in already formatted.
- **`variant`**: `plain` sets each number on the section, and `cards` puts each in a Card, one height per row.
- **`columns`** (2, 3 or 4) defaults to one per item. A number is narrower than a feature, so the row goes two across from sm and shows all its columns from md, a step ahead of Grid. Narrower than sm it is one column.
- **`align`** centres the heading and the numbers. `footer` goes under the row, such as a SectionFooter with a source.
- **The numbers are a list**, and the section is named by its title. A delta's direction is written out for a screen reader, as Stat does.
- blocks-core adds `blockMetricsStyles` and `metricsColumns()`.
