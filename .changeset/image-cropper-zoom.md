---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

ImageCropper reports its zoom rounded to six decimal places, in all four libraries (#315). Zooming all the way out now lands on exactly 1 rather than 1.0000000000000009, and all the way in on exactly 5, and a step that does not change the rounded zoom reports nothing. The docs for `maxZoom` now give its real default, 5, where they said 3; the behaviour is unchanged.
