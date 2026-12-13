---
"@ui-organized/mcp": patch
---

Svelte, Vue and Angular samples put content in the component's slots instead of passing it as a prop. A Svelte sample writes `{#snippet actions()}`, a Vue sample `<template #actions>`, and an Angular sample the slot's marker element (`<div uioCallToActionActions>`) with the marker in `imports`. Angular samples for blocks with slots, such as CallToAction and Footer, no longer say the component lacks the prop.
