---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Skeleton follows the surface it sits on. The fill and the shimmer are now the theme's content colour at low alpha instead of fixed ramp steps, so a skeleton is a faint tint of its background and the sweep stays visible on every surface, in both modes. The shimmer is slower (2s) and rests between passes instead of sweeping continuously.
