---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Tabs that don't fit scroll sideways between two scroll buttons, instead of widening the page (#231). On a 320px screen a row of tabs used to run up to 97px past the edge.

- The buttons sit at the two ends of the list, 24px square, and appear only while the tabs are wider than the space they have. Each one fades out while there is nothing more to see that way, and keeps its room so the tabs don't jump.
- They are for a pointer only: out of the tab order and hidden from screen readers, who already move between tabs with the arrow keys. The tab that gets focus, and the selected tab when the page loads, is scrolled into view.
- Right to left, the start button is on the right.
- Tabs that fit look exactly as before, and vertical tabs are unchanged.
- The underline variant draws its rule across the whole row while it scrolls, and a focused tab's ring is drawn inside the tab, where the scrolling list can't cut it off.
- The tab list now sits in a `div.tabs__header`, which also holds the buttons (`button.tabs__scroll-button`). A stylesheet that targets `.tabs > .tabs__list` should target `.tabs__header > .tabs__list` instead.
- Blocks that scrolled their own tabs (FeatureTabs, Careers, Portfolio, CollectionHeader, ProfileHeader, ResourcePage) get the buttons too.
- New entry `@ui-organized/core/inline-scroll`: the measuring and scrolling the four libraries share.
