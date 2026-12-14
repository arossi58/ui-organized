---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
"@ui-organized/react-blocks": patch
---

Marquee items now sit one `spacing` apart, as documented. They sat two apart, because the gap between items and a margin on each side of every item added up. The margin is gone in all four libraries.

Also fixed: every pass of a marquee jumped back by one `spacing`, where one copy of the items met the next. The space between copies is now part of each copy, so a pass ends where the next began.

In the blocks, LogoCloud's logos stay four `space-06` steps apart, and Testimonials' cards stay `space-06` apart.
