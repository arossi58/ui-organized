---
"@ui-organized/table-core": patch
---

Data table headers no longer cut off in narrow columns ("Stat…"). Header widths are measured in fractional pixels and rounded up, where they used to round down a fraction short. They are measured again once the page's web fonts load, since a font that swaps in after the first render widens the labels.
