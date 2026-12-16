---
"@ui-organized/vue-blocks": patch
---

Passing `eyebrow` to a Vue block is now a type error, as it is in React, Svelte and Angular. vue-tsc took it as an attribute before, and Vue drew it on the block's root element as `eyebrow="…"`. The blocks now declare it as `never`, so Vue drops it at run time too.
