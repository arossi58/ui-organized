---
"@ui-organized/charts-core": minor
---

New `serializeChartSvg(root, options)`: a drawn chart's plot as a standalone SVG, with each paint as the browser computed it and each line of text where it was drawn, so it reads the same with no stylesheet or webfont. With `{ tokens: true }` each element is also named, in its `id`, by the design tokens its paint and type came from, which is how Figma's chart components bind back to its variables. A page that doesn't call it ships none of it. No framework component uses it yet; the chart frame's download control follows.
