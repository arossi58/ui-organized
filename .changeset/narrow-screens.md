---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Seven components now fit a 320px phone screen (#231). Where they already fit, nothing changes.

- Calendar's day cells shrink to fit, down to 28px.
- CheckboxCardGroup and RadioCardGroup show fewer columns when the cards would be narrower than 8rem (6rem at the small size). `columns` is now the most they show.
- A NavigationMenu panel drops to one column when its columns don't fit. In a window too narrow for the whole panel, it now stops 16px from the edge, as intended. It used to be 18px wider than that.
- PinInput's cells shrink, down to 24px.
- Toolbar wraps onto a second row.
- Pagination switches to previous, "Page 3 of 9" and next when its page numbers don't fit. A new `compactLabel` prop sets that text for other languages.
- Horizontal Steps scroll sideways when they don't fit, and keep the current step in view.
