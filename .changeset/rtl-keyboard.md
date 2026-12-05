---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
"@ui-organized/table-core": minor
"@ui-organized/react-table": minor
"@ui-organized/svelte-table": minor
"@ui-organized/vue-table": minor
"@ui-organized/angular-table": minor
---

Right-to-left keyboard and positioning: arrow keys, pointer maths and overlay sides now follow `dir="rtl"` in the components that handle them themselves, which brings Angular level with the Ark-based libraries.

- **Angular direction.** `provideDirection(dir)` sets the direction for an app (or a signal, to switch it at runtime), and `injectDirection()` reads it as a signal. Both sit on the CDK's `Directionality`, which already reads `<html dir>`, so a page that sets `dir="rtl"` needs nothing more.
- **Angular arrow keys** follow the direction wherever zag's do: Tabs, Calendar, DatePicker, Menubar, NavigationMenu, RatingGroup, AngleSlider, Splitter, Carousel, TagsInput, PinInput, TreeView, Tour, Range and ColorPicker. ToggleGroup keeps ArrowLeft as previous, as zag's does.
  - Pointer maths turn round with the layout: Range, AngleSlider, ColorPicker, RatingGroup's half stars and Splitter's drag. Range fills from the right, AngleSlider and ColorPicker draw mirrored, and Marquee's `start` travels right.
  - Anchored overlays keep `side="left"` and `"right"` physical under `rtl`, as floating-ui does, where the CDK would have swapped them. They also take the component's direction rather than only the root's.
  - Command menu's parts carry the page's `dir` instead of a fixed `ltr`.
- **Menubar and Calendar** (React, Svelte and Vue), which handle their own arrows, read the direction from `DirectionProvider`: ArrowLeft is the next trigger and the next day.
- **Data table.** table-core takes `dir` in `CoreTableOptions`, and the four adapters pass the library's direction in. ArrowLeft moves to the next cell, a resize handle widens with ArrowLeft, a drop lands on the side the pointer is on, and pinned columns use `inset-inline-*`. New exports: `TableDirection`, `forwardArrow(dir)` and `tableDirection(table)`.
  - The adapters now need `@ui-organized/react`, `svelte`, `vue` or `angular` 6.3.0 or later.
- **`useDirection()`** (Svelte and Vue) reads `"ltr"` outside a component instead of throwing, so `createDataTable` and `useDataTable` still work outside one.
- **Core** exports `logicalKey(key, dir)`, zag's `getEventKey`: the key a press stands for in a left-to-right page.
- **Docs:** a new Foundations page, Right-to-left.
