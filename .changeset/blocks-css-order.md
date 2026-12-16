---
"@ui-organized/blocks-core": patch
---

Blocks look the same whichever stylesheet loads last. A Svelte or Vue component imports its own CSS from its JS, so the bundler can put it after the blocks' stylesheet, and a block's rule that only matched a component's weight lost. SettingsSection `variant="card"` stacked its heading over its controls, and CategoryFilters indented its groups by 12px. The other overrides at a component's own weight now hold too: the linked titles in Awards, Entry, Careers, Events, ProductCard, Cart, Checkout and ActivityFeed, an Integrations tile, a Changelog change's link, a linked product rating and its stars' cursor, Reviews' stars, CategoryFilters' radio list, OnboardingChecklist's chevron, and the weight of a ComparisonTable plan's description.
