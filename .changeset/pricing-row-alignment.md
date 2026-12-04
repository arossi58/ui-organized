---
"@ui-organized/blocks-core": patch
"@ui-organized/react-blocks": patch
---

`Pricing`: the plans in a row line up part by part. When one plan's description wraps to more lines than its neighbours', every plan's price, divider and button moves down with it, so they stay level across the row instead of only the buttons meeting at the foot. The plans share their rows through CSS subgrid; a browser without subgrid keeps the old layout. Stacked plans are spaced as before.
