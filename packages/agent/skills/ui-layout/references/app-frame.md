# The frame of a web app

The frame is what stays while the page changes: bar, navigation, page, and sometimes a side panel. Build it once, and
use it on every screen.

## Pick one

| The app has | Frame |
| --- | --- |
| Up to 5 places, wide content | Top bar only |
| 5 or more places, or people in it all day | Side navigation, with a thin top bar or none |
| Several workspaces, each with its own places | Side navigation with a switcher at the top. Two side columns at most |
| One object worked on for a long time: document, canvas, map | Thin top bar, tools at the edges, the object everywhere else |
| One task with an end, or against the clock: checkout, exam, a check in the dark | No navigation while it runs: name, progress, a way out, and the whole screen for the task |
| A job at a counter, door or bench | One column of large controls, and the current item always in view |

## What goes where

- **Top bar**: product or workspace, search, then account. Not the page's own actions.
- **Side navigation**: places in groups of up to seven, with settings and help at the end. Icons and words. Folded to
  icons, each still has a name on hover and focus. If it scrolls, it scrolls by itself.
- **Page header**: title, a line of status, one main action, the rest in a menu. The same height and place on every page.
- **Toolbar**: search, filters and view, directly above what they change.
- **Side panel**: about the thing selected. It says which, and closes without losing the selection.
- **Bottom bar**: only while there's something to save or act on together.
- App-wide messages go above the frame, page messages under the page header.

## Sizes to start from

Side navigation 240 to 280px, folded 56 to 72. List pane 320 to 400. Side panel 320 to 400. Top bar 48 to 64. The
page itself is flexible, with a cap that fits its content: forms 640px, reading 65ch, records about 1100px, and none for
tables, boards and maps. Line up the page header with what's under it, whatever the cap.

**Subtract the frame.** At 1280px, a 260px navigation and a 360px panel leave 660px for the page. If the page needs more,
the panel overlays, or the navigation folds.

## What scrolls

- **The page scrolls** by default, under a sticky bar. The browser's find, Back and phone toolbars then work.
- **Panes scroll** only when people work across them: list and detail, chat, editor. Then the frame is exactly the window's
  height and each pane scrolls by itself.
- Never both. One scrolling area inside another in the same direction traps the wheel and the thumb.
- Everything pinned together takes under a quarter of the window's height. In a short window, shrink the bars and headers.
  Panes still scroll by themselves there: merging them into one long page loses people's place.
- Choosing a row changes the detail and nothing else. The list isn't redrawn and doesn't move.
- Messages that pop up never cover the pinned action.

## As it narrows

First name **the pair people look back and forth between**: a request and its record, a form and its source. That pair
stays side by side the longest. Everything else gives way before it, in this order: extra margin, side panel (to an
overlay), navigation (to icons, then a menu or bottom tabs), the queue or list (to its own screen, with previous and next
beside the item). With only a list and a detail, the detail wins.

- The main action and the page title never go. Set each step where the content gets tight, not at a device's name.
- Narrowing shows the pane they were last working in, not the first one.

## Working CSS

```css
.app { --bar: 3.5rem; display: grid; min-height: 100dvh;
  grid-template: "bar bar" var(--bar) "nav page" 1fr / 16rem minmax(0, 1fr); }
.app-bar { grid-area: bar; position: sticky; top: 0; z-index: 1; }
.app-nav { grid-area: nav; position: sticky; top: var(--bar); align-self: start;
  max-height: calc(100dvh - var(--bar)); overflow-y: auto; }
.app-page { grid-area: page; min-width: 0; container: page / inline-size; }
@media (max-width: 56rem) {
  .app { grid-template: "bar" var(--bar) "page" 1fr / minmax(0, 1fr); }
  .app-nav { display: none; } /* The same links, in a dialog the bar opens, or in bottom tabs */
}
@media (max-height: 30rem) { .app { --bar: 2.5rem; } }

/* Two panes that scroll by themselves, and one at a time when the page is narrow */
.panes { display: grid; grid-template-columns: minmax(16rem, 22rem) minmax(0, 1fr); height: calc(100dvh - var(--bar)); }
.panes > * { min-width: 0; overflow-y: auto; }
@container page (max-width: 44rem) {
  .panes { display: block; height: auto; }
  .panes > * { overflow: visible; }
  .panes[data-open="false"] > :last-child, .panes[data-open="true"] > :first-child { display: none; }
}
```

## Remember

Panel widths, folded navigation and the chosen view belong to the person: keep them. The open record, tab, filters and
page belong in the URL. Order in the code is bar, navigation, page, panel, with a skip link first.
