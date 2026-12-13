---
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
"@ui-organized/react-blocks": minor
---

Accordion takes a `headingLevel`, from 2 to 6, in React, Svelte, Vue and Angular. Every item's trigger sits in a heading of that level, so an accordion under an `h3` can set 4 and keep the page's outline in order. It defaults to 3, the level every item had before. Angular exports the `AccordionHeadingLevel` type.

FAQ passes its Accordion one level below its own title, so the questions now sit under it in the outline. Under the default `h2` title they are `h3`, as before. Under an `h3` title they move from `h3` to `h4`.
