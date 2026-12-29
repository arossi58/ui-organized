---
"@ui-organized/angular-blocks": patch
"@ui-organized/vue-blocks": patch
---

Blocks keep their links, buttons and form controls when a page hands them equal data in new objects, as React's and Svelte's do. A refetch, or a parent that builds its arrays anew on every render, replaced each one in Angular and Vue, so a focused link or checkbox lost focus to the page. Angular's blocks made a new injector for every link each time their list changed, and Vue's made new components for the panels, slides and items they hand an Accordion, Tabs, Carousel or Marquee. Both now keep them by each item's key, as the Angular and Vue blocks already key the elements, and update them in place; an item that leaves the list takes its own with it.
