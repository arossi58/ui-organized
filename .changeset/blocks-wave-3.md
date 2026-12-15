---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
"@ui-organized/svelte-blocks": minor
"@ui-organized/vue-blocks": minor
"@ui-organized/angular-blocks": minor
---

Nine new content blocks, in React, Svelte, Vue and Angular: CollectionHeader, DetailHeader, BlogPosts, Portfolio, Careers, Events, Changelog, LinkPage and PageLoader.

- **CollectionHeader:** the top of a listing page, with a category filter, a search field and a slot for one featured entry.
- **DetailHeader:** the top of a post, an event or a case study: a breadcrumb trail, tags, a byline, a row of facts, a countdown and media, stacked, split or over a cover image.
- **BlogPosts** and **Portfolio:** entries as cards in a grid, a list, a featured layout or masonry. Each card is one link. Portfolio filters by category and announces the count.
- **Careers:** openings grouped by department, narrowed by tabs or a select.
- **Events:** a list or cards, each with a date block and a register action.
- **Changelog:** releases with an anchor per version, and changes grouped by kind.
- **LinkPage:** an avatar, a stack of links and a row of social links.
- **PageLoader:** a spinner or a bar, with an optional delay, that marks the content it wraps busy and inert.

The blocks show data the caller already has: none fetches, sorts or formats a date.

The default count labels now read right for any number: `resultsLabel` is "Results: {count}" (it was "{count} results", in Integrations too).
