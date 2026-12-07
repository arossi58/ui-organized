---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
---

**Carousel:** a carousel resized while it slides to a page (a phone rotated, a window resized just after Next) comes to rest on that page again, instead of stopped between two slides with neither whole in view. zag 1.49, which Ark 5.40 brings, stopped re-aligning the strip after a resize that lands mid-scroll; React, Svelte and Vue now do it themselves once the scroll ends, through `keepCarouselOnPage` from `@ui-organized/core`. Angular's carousel already re-aligned on every resize.
