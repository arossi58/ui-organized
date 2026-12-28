---
"@ui-organized/svelte-blocks": patch
"@ui-organized/svelte": patch
---

Svelte Gallery: closing the lightbox puts focus back on the image it closed on, even after the `images` list has changed. A grid or masonry whose images have ids used to focus whichever image now sat at that one's old place.

Svelte Tour: opening on mount and following a new `stepId` no longer log Svelte's `flush_sync_ignored` warning in dev, and keep working in Svelte 6, which ignores a `flushSync` made while effects run.
