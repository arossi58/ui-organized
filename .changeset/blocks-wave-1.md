---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
"@ui-organized/svelte-blocks": minor
"@ui-organized/vue-blocks": minor
"@ui-organized/angular-blocks": minor
---

Seven new blocks, in React, Svelte, Vue and Angular: FeatureTabs, Team, Timeline, Gallery, Banner, Awards and Integrations.

- **FeatureTabs:** features as tabs or as an accordion beside one shared media area, each with its own title, description, link and media.
- **Team:** people as a grid, cards, a list or an avatar wall, with links per person and a slot for an invitation in the last cell.
- **Timeline:** dated entries down the page or across it, optionally alternating sides and revealing as they scroll in. It honours reduced motion.
- **Gallery:** images as a grid, masonry or a carousel, with an optional lightbox that pages by arrow keys and returns focus to the image it opened from.
- **Banner:** an announcement as a bar, a floating strip or a card, with a link, a dismiss button and a countdown through Timer. It takes a `brand` tone on top of a section's four.
- **Awards:** recognition as a logo grid or a list, each with its issuer and year.
- **Integrations:** a directory of tools as tiles or cards, with a category filter, a search field and a status region that announces the count.

`@ui-organized/blocks-core` carries each block's styles, its data shapes and its logic (filtering, the lightbox's keys, the countdown's remaining time, the reveal observer), which every framework's adapter shares.
