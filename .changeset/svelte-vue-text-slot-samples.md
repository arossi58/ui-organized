---
"@ui-organized/mcp": patch
---

A Svelte or Vue sample puts text in a slot when the component takes that content only as a slot. KanbanBoard's `emptyColumn="No cards"` became `{#snippet emptyColumn()}No cards{/snippet}` in Svelte and `<template #empty-column>No cards</template>` in Vue, where it used to be an attribute that Svelte rejects and Vue ignores. CallToAction's `actions` text goes in its slot the same way. Text still stays a prop wherever a prop of that name takes text, such as a chart's `description` or Input's `startAddon`.
