# @ui-organized/table-core

## 6.5.0

### Minor Changes

- eca40e7: Every stylesheet the library ships now sits in one cascade layer, `ui-organized`, so your own CSS always beats it (#225). That covers the components, the table, charts and blocks, and `@ui-organized/tokens/variables.css`. CSS outside any layer outranks every layer, so your theme and your own rules win over the library's whatever their specificity and wherever they load. This includes a component stylesheet that Vue or Svelte loads later in a lazy route's CSS chunk, which used to override your styles. A theme now also beats `variables.css` if it's imported before it. Inside the layer the library's own rules cascade as before, so nothing renders differently.

  **Check your page-wide resets.** A reset outside any layer now beats the components' own styles too: `a { color: inherit }` would take the colour off every link-styled component, and Tailwind 3's preflight would take off their borders and button styles. Put the reset in a layer ordered before the library's, and declare that order before any stylesheet loads:

  ```css
  @layer reset, ui-organized;

  @layer reset {
    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }
  }
  ```

  With Tailwind 4, declare `@layer theme, base, ui-organized, components, utilities;` first, so its preflight sits below the library and its utilities above it.

  Two internal `box-sizing: content-box` rules are now `!important`, because a layered `!important` still outranks an unlayered rule. The first is blocks' Container, whose column keeps its gutter outside its width. The second is Switch's track in forced-colors mode. A bare `* { box-sizing: border-box }` therefore changes nothing even outside a layer. Three chart rules are `!important` for the same reason, because Unovis injects its own CSS outside any layer: the Sankey's stepped-back and picked-out flows, and the outline of a series set back from its legend. Angular's `overlay.css` stays outside the layer, because its rule has to beat the CDK's own; keep it after `overlay-prebuilt.css`.

### Patch Changes

- 85b7d59: Bars, dots, thumbs and swatches stay visible in Windows high contrast mode, in all four libraries. High contrast repaints every background in the page's own background color, so anything drawn by a background alone disappeared: a Progress or Meter bar, a Range's rail and fill, an AngleSlider's ring, a Switch entirely, a checked Radio's dot, an indeterminate Checkbox's dash, the Carousel's dots, the SegmentedControl's chosen segment, Steps' circles and lines, a ScrollArea's thumb, a Splitter's handle, a Drawer's grabber, a field's required dot, the DataTable's column resize handles and the ColorPicker's swatches. They are now drawn in the high contrast theme's own colors: a track takes an outline, a fill or a chosen item takes the theme's highlight color, and a disabled one its disabled color. The ImageCropper's handles are filled, so they read over any photograph, and a ColorPicker swatch keeps its real color, since that color is what it offers. ServiceStatus's history ticks and legend show again too, but in one color, or the disabled color for no data: high contrast has no colors for the five states, so a tick's state stays in its label and tooltip, and the service's in its Tag. Nothing changes outside high contrast mode.
- 85b7d59: Safari no longer reports an uncaught "ResizeObserver loop completed with undelivered notifications" error from PromptInput and DataTable. PromptInput set its height inside its resize observer, and DataTable's state changes re-rendered Vue and Svelte tables there too. Both now wait for the next animation frame. PromptInput still fits its text as soon as it appears, and a DataTable reads its width, cells and scroll state at once when it mounts, so a narrow table paints as cards from its first frame in all four libraries, where it used to paint one frame as a table first. A change of width now reaches PromptInput's height, and the table's layout, one frame later. The table's horizontal scroll watcher, which each adapter had its own copy of, is now `watchHorizontalScroll` in table-core.
- 85b7d59: Right-to-left styles follow the page's `dir` after a Vite 8 build (#287). The stylesheets used `:dir(rtl)`, which Lightning CSS, Vite 8's CSS minifier, rewrites for older browsers into a list of `:lang()`s. In an app built that way, mirrored chevrons, Sheet slides, Calendar range bands, DataTable's pinned-column shadows and the other rules followed the page's language: a page with `dir="rtl"` and no right-to-left `lang` stayed unmirrored, and one with `dir="ltr" lang="ar"` mirrored. Angular's own build kept `:dir()` and was unaffected.

  The 22 rules now multiply by `--direction-sign`, which core's `base.css` sets to `1` or `-1` from the nearest `dir` attribute, and which every build leaves alone. It follows `dir` as `:dir()` did, a `dir="ltr"` island inside a right-to-left page included. The one difference: under `dir="auto"` these rules take the parent's direction instead of one read from the text. An app can multiply by `var(--direction-sign, 1)` in its own CSS for the same effect. Stylelint now bans `:dir()` in the library's stylesheets.

  On 6.4 or earlier, set Vite's `build.cssTarget` to `["chrome120", "safari16.4", "firefox121"]` to keep `:dir()` as written.

- 85b7d59: Clicking a row's own controls no longer opens the row (#281). In Svelte, Vue and Angular, a table with `detail` or `onRowClick` opened the row's details, or called `onRowClick`, for a click on the row's checkbox, its actions button or any other control in it, so the panel came up over whatever the control had just done. A click on a link, button, input, label or any element with a control role now belongs to that control alone, as it already did in React.

  The rule now lives in table-core as `isRowActivationClick(event)`, which all four libraries use. Card mode was already right: there, only the card's title button opens it.

- 85b7d59: DataTable virtualizes only when it has a height cap, and keeps the focused row rendered:
  - Svelte's table no longer throws past 50 rows. It drives TanStack's `Virtualizer` from runes, so a changed row count or overscan reaches it (#279).
  - Only a table with a `maxHeight`, the table's own or its viewport part's, virtualizes. An uncapped table renders every row plainly, with no virtualizer and no per-row measuring. Setting `virtual` on an uncapped table warns once in development (#282). A table whose height comes only from CSS no longer virtualizes: pass that height as `maxHeight` instead.
  - The viewport part's `maxHeight` counts as a cap in all four. Angular's `uioTableViewport` takes the input too, and `uioDataTable`'s `virtual` is now unset by default instead of `true`.
  - The row holding focus stays rendered while it is scrolled out of the window, so focus is not dropped on the page (#285).

- Updated dependencies [eca40e7]
- Updated dependencies [85b7d59]
  - @ui-organized/tokens@3.8.0

## 6.4.0

### Patch Changes

- d89bc49: Layout fixes found in the Theme Builder's example app.
  - Sidebar: the nav no longer shows a scrollbar, which took its width out of the collapsed rail and clipped the selected item. Instead, each edge fades while there are more pages past it.
  - Data table: columns no longer get narrower than their content at the table's real cell padding. A scaled-up spacing or a `lg` table used to cut the selection checkbox in half and truncate short headers ("O.."). Each column is now at least its padding plus room for its content, and its header label whole (up to 160px), so the table scrolls sideways instead. Pinned columns stay aligned.
  - Blocks: OnboardingChecklist's check is centred in its circle at any spacing. The Changelog's version column, Checkout's summary, the Locations map and the Reviews summary stick below a sticky HeaderNav rather than under it. The offset is `--block-sticky-offset`, which a page with a taller header can set.

- 2a8597b: Data table headers no longer cut off in narrow columns ("Stat…"). Header widths are measured in fractional pixels and rounded up, where they used to round down a fraction short. They are measured again once the page's web fonts load, since a font that swaps in after the first render widens the labels.
- Updated dependencies [2875f23]
- Updated dependencies [ff1f490]
- Updated dependencies [90671da]
  - @ui-organized/tokens@3.7.0

## 6.3.0

### Minor Changes

- 8d3f6cb: EmptyState, in all four libraries. It shows what to put where content would be but isn't: an icon or illustration, a title, a sentence on why, and the actions that fill the space.
  - `icon` draws a neutral FeaturedIcon sized to the empty state. The `media` slot overrides it, for an illustration.
  - `actions` is a slot. In Angular it is `div[uioEmptyStateActions]`, and media is `div[uioEmptyStateMedia]`.
  - `size` is `sm` for a table cell or card, `md` for a panel, or `lg` for a page.
  - The title is a paragraph unless you set `headingLevel` (1 to 6), so the default never breaks a page's heading outline.

  The tables' empty state is now this component at the small size, so all four `TableEmpty`s look the same as an EmptyState elsewhere. `TableEmpty` and the `empty` table option both gain an `icon`.

- 2301365: Right-to-left layout: every component stylesheet is now written in logical properties, so a page with `dir="rtl"` gets a mirrored layout, and a new `DirectionProvider` carries the direction into the interactive components. Nothing changes in a left-to-right page.
  - **Logical CSS:** core and table-core use `padding-inline-*`, `inset-inline-*`, `border-inline-*` and `text-align: start|end` where they used physical sides. That covers the Switch thumb, Input icons and add-ons, the Dialog close button, the vertical Tabs rail, the sidebar, the Select and Accordion triggers, the Combobox input's corners, the toast corner, and the table's headers, pinned edges, resize handles and column tools.
    - Effects that travel sideways run the other way under `dir="rtl"`: the Skeleton shimmer, the indeterminate Progress, the Marquee's edge fades, the Calendar's range band, the table's settings drawer and selection bar, and the Sheet's slide.
    - A stylelint rule now rejects physical sides in the published stylesheets. A deliberately physical rule, such as a compass-point resize handle, says why behind a disable comment.
  - **Mirrored glyphs:** the components' "previous" and "next" chevrons, breadcrumb separators, undo and list glyphs face the other way under `dir="rtl"`. `Icon` adds `icon--mirror` to them, and `Icon.css` flips that class; add it to your own icon for the same. TreeView's open chevron turns the matching way.
  - **Sheet `side`** gains `start` and `end`, which follow the direction, and `end` is the new default. In a left-to-right page `end` is the right edge, exactly as before. `left` and `right` are unchanged and stay physical. AppShell's sidebar sheet opens from `start`, and the tables' row-detail sheets and HeaderNav's menu from `end`.
  - **`DirectionProvider`** (React, Svelte and Vue) tells the interactive components the direction, so the parts they stamp with `dir` and the corners they place things in follow it. Wrap the app in `<DirectionProvider dir="rtl">` beside `<html dir="rtl">`; `useDirection()` reads it. Ark reads direction from its locale, so the provider passes Ark's locale on in a script of that direction (`en-US` becomes `en-Arab-US`), which formats dates and numbers as before. The toast still lands in the `bottom-end` corner under `rtl`, where zag would have put it bottom-right.
  - **Core** exports `MIRRORED_GLYPHS`, `isMirroredGlyph`, `ICON_MIRROR_CLASS`, `arrowStep(key, dir, orientation)`, `localeDirection(locale)` and `localeForDirection(locale, dir)`, plus the `Direction` type.

- 9c526b5: Right-to-left keyboard and positioning: arrow keys, pointer maths and overlay sides now follow `dir="rtl"` in the components that handle them themselves, which brings Angular level with the Ark-based libraries.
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

- 952eab2: The table's settings button opens a Columns drawer inside the table, and the horizontal scroll arrows animate in and out.
  - **Columns drawer** (`hideableColumns`): the settings button opens a 320px panel over the table's body (the scroll viewport, or the card list in card mode). It sits flush with the table's right edge, always matches the body's top and height, and nothing underneath moves. Its shadow falls on the left edge only. The list scrolls between the title and the footer. It is a non-modal dialog. Focus moves to the first column's checkbox when it opens, and Escape, its close button or the settings button closes it and hands focus back. It replaces the Columns menu. `TableViewOptions` keeps its name and its `label` prop, and `className` now goes on the drawer.
  - **Show and hide**: one checkbox per column, in on-screen order, labelled with the column's name. Pinned columns are listed in place and marked "Pinned".
  - **Reorder** (`reorderable`): drag a row's grip to move its column, or focus the grip and press Up or Down. Hidden columns can be moved too. It works whatever the reorder mode, `"toggle"` included, and with pointer events, so touch works. A screen reader hears "Email, position 3 of 6".
  - **Widths** (`resizable`): each column has −, a width field, + and Auto. − and + step it by 24px within its `minSize` and `maxSize`. The field takes a typed width (`240` or `240px`), applied on Enter or when focus leaves, clamped to the bounds, and puts the current width back for anything that isn't a number. Auto fits the column to its header and the rows on screen (the current page, or the virtualizer's window).
  - **Reset and Save**: every change applies as it is made. Save closes the drawer. Reset puts visibility back to `defaultColumnVisibility` (not to "everything shown"), column order to definition order, and every width to the column's own, and the drawer stays open. Pinning is untouched. These replace "Reset order" and "Reset widths".
  - **Card mode**: the drawer only shows and hides columns, with no grips or widths, because cards follow `meta.priority` and have no column widths.
  - **Scroll arrows**: the pair slides in and out instead of mounting and unmounting, so the toolbar controls beside it move smoothly instead of jumping. With reduced motion it fades. It stays in the DOM with `hidden` while nothing overflows.
  - **table-core**: `.data-table` is now `position: relative` (the drawer's containing block). New exports: `columnSettingsItems`, `settingsMovable`, `settingsWidthStep`, `settingsFitWidth`, `parseSettingsWidth`, `resetColumnSettings`, the drawer's label and announcement helpers (`SETTINGS_RESET_ANNOUNCEMENT` among them), `SETTINGS_WIDTH_STEP`, `dropSideAtY`, and the DOM helpers `trackSettingsInset`, `startSettingsDrag`, `measureColumnFit`, `focusSettings`, `focusSettingsGrip` and `settingsTriggerOf`. The token contract adds `--color-surface-overlay-tertiary`, `--type-font-heading`, `--type-leading-heading-small` and `--type-weight-heading-strong`.
  - **Icons**: a `grip` system glyph for the drawer's drag handles: lucide and tabler `grip-vertical`, and heroicons `arrows-up-down`, since Heroicons has no grip.

### Patch Changes

- 5aeb53b: `hideableColumns` is documented. It adds a Columns button to the toolbar, which opens a drawer listing the columns people can show or hide, with a grip to move each one when the table is `reorderable` and a width control when it is `resizable`. Its Reset puts visibility, order and widths back. It is off by default; leave a column out of the drawer with `meta.hideFromViewOptions`.

  The `reorderable` docs no longer promise a "Reset column order" item in a Columns menu. The reset is the drawer's Reset, so it is there only with `hideableColumns`.

- 11e4ec8: Text columns sort as text. TanStack chooses "alphanumeric" or "text" for a column of strings and "datetime" for one of dates, but finds sort functions only by name, in a registry table-core left empty. So every string column fell back to a plain comparison (capitals first, "Plan 10" before "Plan 2") and logged "sortFn 'text' (auto) … is not registered" in development. TanStack's six built-ins are now registered in every table, in all four libraries: string columns ignore case and order the numbers in them by value, and a column can name one with `sortFn: "textCaseSensitive"` (the names are type-checked). The registry is exported as `TABLE_SORT_FNS`.
- 62a52d0: DataTable: the mouse wheel over a table scrolls the page again. A table wider than its container scrolls sideways, which made its viewport a scroll container, and with overscroll contained on both axes a vertical wheel over it went nowhere: the viewport had nothing to scroll down and the page was kept from taking it. Containment is now sideways only, so swiping along a wide table still never triggers the browser's back gesture. A table with `maxHeight` scrolls inside itself as before, and passes the scroll on to the page once it reaches its end.
- Updated dependencies [eac425a]
- Updated dependencies [dd85153]
- Updated dependencies [8d35c6a]
- Updated dependencies [b50eb13]
- Updated dependencies [7766c5f]
- Updated dependencies [67a26fb]
- Updated dependencies [f6b3af2]
- Updated dependencies [7eba10e]
- Updated dependencies [b5607b0]
- Updated dependencies [61d98cd]
- Updated dependencies [f4c4b2d]
  - @ui-organized/tokens@3.6.0

## 6.2.0

### Patch Changes

- Updated dependencies [d77dcaa]
- Updated dependencies [abddf1f]
  - @ui-organized/tokens@3.5.1

## 6.1.0

## 6.0.0

### Major Changes

- 2a6ea22: **Ten packages move to one version line at 6.0.0.**

  Nine of them have never been published. The tenth, `@ui-organized/react`, was at 5.1.0 and is the reason the shared line starts at 6: a group cannot go backwards, so it takes the highest version in it and moves up together.

  **This is a renumbering, not a breakage — and it is worth being exact about that.** `@ui-organized/react`'s public API is unchanged: nothing was removed from its barrel (96 export lines became 140), its `exports` map is byte-identical, and its peer dependencies are untouched. The only change to its manifest is internal — it now depends on `@ui-organized/core` instead of `class-variance-authority`. If you are upgrading from 5.1.0 and only use `@ui-organized/react`, there is no migration: install, and the same imports resolve to the same things.

  The reason for the major is that **the design system stopped being one library.** Ten packages that ship together and depend on each other by exact version are much easier to reason about on one line than on ten, and the alternative — `react` at 5.2.0 beside `core` at 0.2.0 and `react-table` at 1.0.0 — makes "which versions go together" a question every consumer has to answer from a changelog.

  **What is actually new.** `@ui-organized/core` holds the CSS, the style recipes and the token contract, and the four framework libraries render against it: `@ui-organized/react`, `@ui-organized/svelte`, `@ui-organized/vue` and `@ui-organized/angular`, each with the same 68 components. The data table ships as an engine (`@ui-organized/table-core`) plus one adapter per framework. Every one of those is checked against React's DOM by a parity harness rather than asserted — the four libraries render the same markup, carry the same ARIA and answer the same keys, and the gates that prove it run on every commit.

  `@ui-organized/core` is a **dependency** of each framework library, not a peer, so nobody has a new install step and no import path changed. `@ui-organized/tokens` and `@ui-organized/utils` keep their own version lines: they are consumed by things outside this group.

### Minor Changes

- c5c2036: **New: a data table**, shipped as two packages — `@ui-organized/table-core` (framework-free engine, owns the CSS) and `@ui-organized/react-table` (the React adapter).

  It is deliberately outside `@ui-organized/react`. A table engine plus a virtualizer is a transitive dependency that every consumer of `Button` would otherwise pay for at install time, and the component library has 71 components that need none of it.

  ```ts
  import "@ui-organized/tokens/variables.css";
  import "@ui-organized/react/styles";
  import "@ui-organized/react-table/styles";
  ```

  `@ui-organized/react` is a **peer** of the adapter, not a dependency — two copies of the design system in one tree would mean duplicated global CSS and duplicated Ark context.

  **Three layers.** `useDataTable()` is the headless hook and exposes the raw TanStack instance as its escape hatch; `Table` / `TableHeader` / `TableBody` / `TableRow` / … are the styled parts, flat-exported to match the repo's convention (`DialogContent`, never `Dialog.Content`); `<DataTable>` is the wrapper, and it composes exactly the parts a consumer would compose by hand.

  **Real `<table>` semantics, virtualized.** Rows above the threshold are windowed with leading and trailing spacer rows inside `<tbody>`, rather than the usual `display: grid` plus absolute positioning — that approach destroys the implicit table roles and forces a hand-rolled ARIA grid, which is expensive to get right under a blocking axe gate. `aria-rowcount` and `aria-rowindex` report the position in the whole dataset, so a screen reader says "row 4,312 of 100,000" rather than "row 4 of 30".

  **Two accessibility modes, chosen automatically.** A table with nothing operable in it stays a plain `table` inside a labelled, focusable scroll region. One with selection, inline edit or row activation becomes a `role="grid"` with roving tabindex — arrows, Home/End, Ctrl+Home/End, PageUp/PageDown (which also drive the virtualizer), Enter to activate or edit, Space to select, Shift+Arrow to extend a range.

  **Filtering is composable, not a row of controls.** A filter is **identifier + relative + value** — "Role · is any of · Owner, Admin". Users start one from the icon-only funnel in the header, and each becomes a segmented `Chip` on the line below: the field segment opens a menu of columns (plus **Remove filter**), the operator segment a menu of operators, and the value segment the value editor. Several conditions may target one field and are ANDed, so "joined after X" and "joined before Y" is a window expressed as two independently removable chips. A condition with no value yet is shown but deliberately does not filter, so adding one never blanks the table. Faceted counts sit beside each enum value and reflect every _other_ applied filter, so they say what ticking that value would actually do; a value that would match nothing is disabled unless it is already selected. `meta.filter: true` is enough to expose a column — the type is inferred from the data — and the opt-in is structural, so `getCanFilter()` and the picker cannot disagree.

  **The header row is yours on the left, the table's on the right.** `actions` takes your own buttons — each with whatever `intent` the page needs, so exactly one of them can be the call to action — and a vertical rule separates them from the table's own chrome: sort, filter, export, columns. The rule renders only when there is something on both sides of it. The sort menu is new and is on whenever any column is sortable: in table mode it duplicates the column headers, but in **card mode it is the only sort control there is**, and a table that silently loses sorting at 640px is a table that is broken on phones. Two **scroll buttons** close the row, and only while the viewport is actually hiding columns — a mouse with no horizontal wheel and an overlay scrollbar that paints only while it moves leave "there are more columns over there" as something the user has to guess at. Each half is disabled at its own end, and `useDataTable().scroll` carries the same state for a hand-built toolbar.

  **In v1:** sorting, client and server filtering, global search, pagination, sticky header, pinned columns, toolbar scroll buttons when the columns run off the edge, row and range selection including "select N hidden rows", bulk actions, row actions, column resize / reorder / visibility, inline editing with optimistic rollback, a row detail sheet with a dirty guard, card mode below the breakpoint, CSV export and TSV clipboard copy, loading / empty / error states, and `manual` server mode with infinite scroll.

  **Not in v1:** grouping and aggregation, expandable sub-rows, URL or localStorage state persistence.

  **The framework boundary is enforced, not intended.** `table-core` owns the column model, the prop builders, every behaviour and the entire stylesheet, and imports no framework: ESLint bans `react`, `react-dom`, `@ui-organized/react` and the per-framework TanStack adapters from `packages/table-core/src/**`, and a unit test asserts the published manifest declares no framework dependency or peer. Adding a Vue table is then a new `packages/vue-table` depending on `table-core` plus `@tanstack/vue-table` — same class names, same stylesheet, same token contract, no fork of the logic.

  `DataTableQuery.filters` reports the conditions verbatim — flat JSON primitives with an explicit operator, rather than an opaque per-column value a server would have to reverse-engineer. `JSON.stringify(query.filters)` is therefore a valid cache key or URL parameter. Relative dates arrive unresolved, because the server's clock is the authority; `resolveRelativeDates` is exported for consumers who prefer to pin them client-side.

  **Dates are compared as the local calendar day they denote.** The date predicate reduces a `Date` using its local parts rather than `toISOString()`, which is UTC and reported the previous day for any `Date` built from local parts west of Greenwich. It also rejects a string that is not an ISO date instead of slicing it to ten characters and comparing the result — `"March 3, 2024"` was becoming `"March 3, "` and silently matching the wrong rows.

  Every one of the 54 tokens in `packages/table-core/token-contract.json` is already required by `@ui-organized/react`, so no existing theme has to change.

- **The data table: column reordering, a selection footer, and date columns in any format.** All three are in every adapter, on the same engine.

  **Reordering columns.** `reorderable` lets people rearrange the columns, and every way of doing it moves one column and stops at the same places:
  - Drag a header onto another. A line on the near or far edge shows where it lands.
  - Click the header's ‹ › buttons, which step it one place, past any hidden column.
  - Press Alt+← / Alt+→ on a focused header, in an interactive table, where the header's buttons are not tab stops of their own.

  ```tsx
  <DataTable reorderable … />          // or "always": movable at any time
  <DataTable reorderable="toggle" … /> // only inside a reorder mode
  ```

  With `true` or `"always"`, the move buttons appear when a header is hovered or focused. With `"toggle"`, the toolbar gets a **Reorder** button (`TableReorderToggle`), and **Done** puts the buttons away again, for tables whose headers are busy enough that a stray drag would surprise. The table's own columns (the checkbox and row actions) and pinned columns never move, and **Reset column order** is in the Columns menu. The headless layer's `reorder` (`useDataTable().reorder` in React) exposes the same state for a hand-built header. The ordering itself (`stepColumn`, `dropColumn`, `isMovableColumn` and the rest) is in `@ui-organized/table-core`.

  **The selection footer.** While rows are selected, `TableSelectionFooter` under the rows counts them and offers to reach past the page: "Select 99,981 hidden rows". It counts the rows it would _add_, not the matching total, because the total reads as though the rows on screen were not already in it. The bulk actions stay in the toolbar row, where they replace the sort, filter and table controls until the selection is cleared. `<DataTable>` places the footer for you.

  The header checkbox now acts on what it shows. From empty it selects the rows in view; from checked or mixed it clears the **whole** selection, including rows on other pages or scrolled out of a virtualized window. It shows mixed whenever anything is selected short of every row in view, including rows out of view, so a selection can always be cleared from the header.

  **Date columns in any format.** Inside the table a date is always an ISO day, `YYYY-MM-DD`, which is what lets 100,000 rows sort and filter without building a `Date` per row. `meta.date` converts on both sides of that:
  - **`parse`** reads whatever the data holds (`"11/10/2026"`, a timestamp, `{ y, m, d }`) and returns a `Date` or an ISO string. It is not needed when the data is already a `Date` or ISO.
  - **`format`** is how the date reads, as `Intl.DateTimeFormat` options (with `locale`) or a function. The cell, the filter chip and the CSV export all use it, so they never disagree.

  ```tsx
  {
    accessorKey: "joined", // "11/10/2026"
    header: "Joined",
    meta: {
      filter: true, // a date filter, no `type` needed
      date: {
        parse: (value) => {
          const [m, d, y] = String(value).split("/").map(Number);
          return y ? new Date(y, m - 1, d) : null;
        },
        format: { dateStyle: "medium" }, // "Nov 10, 2026"
        locale: "en-US",
      },
    },
  }
  ```

  `date: true` marks a column as dates without changing how they read. A column's own `cell` still wins and receives the ISO day from `getValue()`, as does inline editing's `onEdit`. Global search matches the ISO day, not the formatted text. `TableDateDef` and `TableDateSetting` are exported from every adapter.

  Also:
  - **Card mode has sheets.** Sort and Filter are labelled buttons that each open a bottom sheet (`TableSortSheet`, `TableFilterSheet`). The filter sheet lists every filterable field at once, and a badge on the button says how many filters are applied.
  - A date filter's calendar opens above its editor. It was portalled to `<body>` on the same tier as the editor, which painted over it.

- 64db6a0: **The data table, for the other three frameworks.** `@ui-organized/vue-table`, `@ui-organized/svelte-table` and `@ui-organized/angular-table` join `@ui-organized/react-table`, all four on the same `@ui-organized/table-core`.

  ```ts
  import "@ui-organized/tokens/variables.css";
  import "@ui-organized/vue/styles"; // or svelte, or angular
  import "@ui-organized/vue-table/styles";
  ```

  The promise the table's first changeset made — _"same class names, same stylesheet, same token contract, no fork of the logic"_ — is now checked rather than asserted. Every scenario in the parity harness's `DataTable` suite compares all four libraries against React's DOM, and nothing is skipped: the four tables render the same markup, carry the same ARIA and respond to the same keys.

  Each adapter has the same three layers as React's. The headless one is spelled the way its framework spells things — `useDataTable(options)` reading its options reactively, `createDataTable(() => options)` returning getters over `$derived`, `createDataTable(options)` returning signals — and everything below that is the engine.

  **Three things each framework had to answer for itself.** None of them has `useDeferredValue`, and the table depends on the split it provides: the search string and the filter conditions update urgently so a controlled input never lags a keystroke, while the row-model pass they drive reads a deferred copy. All three landed on the same answer — an idle callback with a deadline — deliberately, because three designs for one problem in one design system would be a defect in itself. The roving cursor and the inline-edit focus hand-off port directly; their effect keying does not, and each is written against its own scheduler.

  **Angular's are structural.** Every part is an attribute directive, because HTML's table content model parses an unknown element _out_ of a `<table>` and hoists it before it — a `<uio-table-row>` between `<tbody>` and `<tr>` silently loses every row. That is also what keeps the DOM identical to React's, since a directive adds no node; parts that render nothing in some state remove and restore their own host element. Angular has no prop spread, so core's eleven prop builders are applied by a directive that diffs the previous bag against the next one; and its toolbar is one part rather than six, because six components would be six nodes the other three libraries do not render. That last one is a real difference in what a consumer can compose, and it is written down in the package README rather than glossed.

  **A bug in the shipped React table, found by bringing the others up beside it.** A page-size picker offering 10 / 25 / 50 / 100 has no correct rendering for a `pageSize` of 3, and each framework picked a different wrong answer: a native `<select>` falls back to its first option, so React's showed "10" while the table paged by 3. The fix is in the engine — `pageSizeOptions(offered, current)` folds the size in effect into the offered list, so the control can always show the truth — and all four adapters use it. `pageSize` comes from `defaultPageSize`, a controlled `pagination` state or a restored URL, none of which is obliged to be one of the four offered.

  **ARIA booleans are enumerated, not present.** `aria-selected="true"` and `aria-selected="false"` are two different answers and `aria-selected=""` is neither; the Angular adapter briefly wrote all three as presence, the way a `data-` state flag is written, which reads a selected row to a screen reader as unselected. Fixed, and the distinction is now explicit in the one place that applies attributes.

  Each package ships its own consumer smoke gate — `examples/<framework>-table-smoke`, built for real and its rendered output asserted — because the failures that matter here are consequences of bundling. A wrong `exports` or `sideEffects` entry lets a bundler drop half the table while the build stays green, and `@ui-organized/<framework>-table/styles` resolves to a file that physically lives in `table-core`'s dist, which is exactly the kind of indirection that silently resolves to an empty file. An unstyled table renders, passes every assertion about its markup, and is unusable.

### Patch Changes

- Updated dependencies [e6613d2]
- Updated dependencies
  - @ui-organized/tokens@3.5.0
