---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

NavItem and NavSubItem take an `href`, and render a real `<a>` for it, so a sidebar's pages can be opened in a new tab, bookmarked or copied. `target` and `rel` pass through to the link.

- Disabled, the link drops its `href` and is marked `aria-disabled`, so it can't be followed or reached with Tab.
- An item showing its sub-list stays a button, because a click opens the list. On a collapsed rail, where the list is hidden, the item is the link.
- With a client-side router, keep the `href` and, in the click handler, call `preventDefault()` and navigate for a plain click (one with no modifier key), so a new tab still opens the page. SvelteKit follows the link on its own.
- Angular: `<div uioNavItem [href]>`, `<a uioNavSubItem [href]>`, or `href` on a `NavSubItem` in `subItems`. Set the sub-item's link with `href` rather than `routerLink`, which writes `href` too.
- An AppShell's sheet already closes when a link in it is followed.
- Core: link rows get the same look as button rows, and a disabled link the disabled look.
