---
"@ui-organized/core": patch
"@ui-organized/blocks-core": patch
"@ui-organized/table-core": patch
"@ui-organized/react-table": patch
"@ui-organized/svelte-table": patch
"@ui-organized/vue-table": patch
"@ui-organized/angular-table": patch
---

Layout fixes found in the Theme Builder's example app.

- Sidebar: the nav no longer shows a scrollbar, which took its width out of the collapsed rail and clipped the selected item. Instead, each edge fades while there are more pages past it.
- Data table: columns no longer get narrower than their content at the table's real cell padding. A scaled-up spacing or a `lg` table used to cut the selection checkbox in half and truncate short headers ("O.."). Each column is now at least its padding plus room for its content, and its header label whole (up to 160px), so the table scrolls sideways instead. Pinned columns stay aligned.
- Blocks: OnboardingChecklist's check is centred in its circle at any spacing. The Changelog's version column, Checkout's summary, the Locations map and the Reviews summary stick below a sticky HeaderNav rather than under it. The offset is `--block-sticky-offset`, which a page with a taller header can set.
