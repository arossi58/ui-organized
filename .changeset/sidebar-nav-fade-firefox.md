---
"@ui-organized/core": patch
---

The sidebar nav fades its edges only in browsers with scroll-driven animations. In Firefox the top edge was always faded, washing out the first item, and the bottom never faded. Firefox now shows the nav with no fade.
