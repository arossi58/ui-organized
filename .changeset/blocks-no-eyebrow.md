---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
"@ui-organized/svelte-blocks": minor
"@ui-organized/vue-blocks": minor
"@ui-organized/angular-blocks": minor
---

Breaking: no block takes an `eyebrow` any more, in React, Svelte, Vue or Angular. The prop (an input in Angular) is gone from every block that had one, and the shared `BlockHeadingProps` type no longer lists it, so a block's heading is its title, then its description. Remove `eyebrow` wherever you pass it to a block; TypeScript flags each one. ResourcePage no longer draws `.block-resource-page__eyebrow`, and blocks-core drops that class's rule.

The library's own SectionHeader and PageHeader keep their `eyebrow`, so a Section you compose yourself can still have one.
