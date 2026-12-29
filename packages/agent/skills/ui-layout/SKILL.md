---
name: ui-layout
description: App and page layout patterns for web and mobile, such as shells, panes, list and detail, dashboards and phone screens. Also grids, responsive behaviour, density and scrolling.
---

# Layout

Fixing one page's spacing or overflow needs only this file. For an app, read the one that matches:

| Working on | Read |
| --- | --- |
| Shell, navigation, panes and what scrolls, on the web | [references/app-frame.md](references/app-frame.md) |
| Choosing the arrangement of a screen in a web app | [references/web-screens.md](references/web-screens.md) |
| Tabs, stacks and screens of a phone app, native or web | [references/phone-screens.md](references/phone-screens.md) |
| A phone app on tablets, foldables and resized windows | [references/bigger-windows.md](references/bigger-windows.md) |

## Structure first

1. List what's on the screen and rank it. The top item gets the most space and contrast.
2. Group what belongs together. Groups become regions: header, navigation, main, aside.
3. Choose the container: a single column to read, a grid to browse, a split view to work
   through a list, full width for tables, boards and canvases.
4. Say in one line how it changes when narrow, before you build the wide one.
5. Then size and space it from the scale.

Use the system's layout components (stack, grid, container, app shell) before writing CSS.
UI Organized has AppShell in the main package, and Section, Container and Grid in the blocks package.

## Responsive

- Start at 320px and let content decide where it breaks. Match the project's existing
  breakpoints: `{{design}} learn` lists them when they've drifted.
- **Components respond to their container** (`@container`). **Pages respond to the viewport.**
- Prefer layouts that need no breakpoint: `flex-wrap`, `grid-template-columns:
  repeat(auto-fit, minmax(min(16rem, 100%), 1fr))`, `clamp()`. In type, `clamp()` needs a `rem` part, or it ignores
  the reader's own text size.
- Changing layout means reprioritising, not only stacking. Decide what moves into a
  menu, a sheet or a second screen on a phone.
- Never hide something people need because the screen is small.
- At wide sizes, cap line length and the main column. Don't stretch a form to 1,600px.

| Width | Usually |
| --- | --- |
| Under 600 | One column, bottom or menu navigation, full-screen overlays |
| 600 to 900 | Two columns, collapsed navigation |
| 900 to 1400 | Side navigation, list and detail together |
| Over 1400 | Third panel or wider margins, same line lengths |

## Things that break

- **Sideways scroll**: a fixed width, a long word, or a wide child. `max-width: 100%`,
  `overflow-wrap: anywhere`, and `min-width: 0` on flex and grid children.
- **Full height on phones**: `100dvh` or `100svh`, not `100vh`.
- **Notches and home bars**: `env(safe-area-inset-*)` on fixed bars, with `viewport-fit=cover`.
- **Sticky headers over anchors and focus**: `scroll-padding-top`.
- **Stacking wars**: use layer tokens, and `isolation: isolate` around a component's own layers.
- **Scroll inside scroll**: one scrolling region per axis. `overscroll-behavior: contain` on overlays.
- **Ragged headings**: `text-wrap: balance` on headings, `pretty` on paragraphs.
- **Printing**: pages people print, such as invoices, need `@media print`: no navigation, no dark backgrounds.
- **Zoom**: at 200% zoom and 200% text size, nothing is cut off. Set heights with `min-height`.
- **RTL**: logical properties (`margin-inline-start`, `inset-inline-end`), and mirror
  directional icons.

## Alignment and density

- Fewer edges look calmer. Line up starts across groups, including text with text rather
  than text with a box.
- Icons align to the first line of text, not the middle of a paragraph.
- Density follows use: tight for all-day tools, generous for reading and rare tasks. Change
  it with the size prop or density mode across a region, never one control at a time.
- If it feels cluttered, remove, then group, then add space. In that order.

## Check

`{{design}} look <url> --widths 320,768,1280,1920`, with real long content, one item, no items, and 200% zoom.
