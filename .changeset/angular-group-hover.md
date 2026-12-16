---
"@ui-organized/angular": patch
---

RadioGroup, RadioCardGroup and CheckboxCardGroup items report `data-hover` on `pointermove` and clear it on `pointerleave`, as Checkbox and Switch already do, so an item that slides under a pointer standing still no longer shows hover.
