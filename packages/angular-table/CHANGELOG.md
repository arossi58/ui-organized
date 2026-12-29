# @ui-organized/angular-table

## 6.5.0

### Minor Changes

- 85b7d59: Every package that renders against a token contract now ships it, as `@ui-organized/react` already did: `@ui-organized/<library>/token-contract.json` for the components, and `@ui-organized/<library>-charts`, `-blocks` and `-table` for the charts, blocks and data table. Each is the list of CSS custom properties a theme must define, generated from the stylesheets, so an app's own theme audit can check against the version it installed.

  The charts' contract also lists, under `optional`, the 16 scale steps a theme may define (`--color-chart-seq-1…7`, `--color-chart-div-1…9`), each with the chart colour a chart mixes in its place.

  A chart that mounts under a theme with no chart colours, such as one exported before the charts existed, now warns once: without `--color-chart-*` every series draws black, or not at all.

  `@ui-organized/core/contract` exports `LIBRARIES` and `mirrorPaths`, which its generators use to write each copy.

### Patch Changes

- 85b7d59: The loading skeleton renders again: a table loading with no rows shows its eight skeleton rows, where it used to throw (`"ng-container" tags cannot be used as component hosts` in development, an `insertBefore` TypeError in production) and render nothing. Column footers render too: `footer` on a column now gives the table a `<tfoot class="data-table__foot">`, as in React, Vue and Svelte, through the new `UioTableFooter` part (`<tfoot uioTableFooter>`), which `uioDataTable` adds whenever a column defines a footer.
- 85b7d59: The "Remove filter" item in an Angular DataTable filter chip's menu shows its trash icon again. It named the icon `trash`, which no icon library has under that name (Lucide's is `trash-2`), so the item drew no icon and dev builds logged a missing-icon warning. It now asks for the components' own trash glyph, which maps to whichever icon library is registered, as React, Vue and Svelte do (#214).
- 85b7d59: The toolbar's controls are exported, so an Angular app can compose its own toolbar as React, Vue and Svelte apps can: `UioTableSearch`, `UioTableScrollButtons`, `UioTableActions`, `UioTableSortMenu`, `UioTableFilterAdd`, `UioTableExportMenu`, `UioTableViewOptions` and `UioTableSheetButton`. Each is written on an `<ng-container>` (`<ng-container uioTableSortMenu label="Order" />`) and renders exactly the elements React's does, with no host element of its own, so they go in any order with your own elements between them. Their inputs are React's props, less `className`; `UioTableSheetButton` takes the sheet it opens as `[sheet]`. `UioTableToolbar` is now built from the same parts, and renders what it did before.
- 85b7d59: Safari no longer reports an uncaught "ResizeObserver loop completed with undelivered notifications" error from PromptInput and DataTable. PromptInput set its height inside its resize observer, and DataTable's state changes re-rendered Vue and Svelte tables there too. Both now wait for the next animation frame. PromptInput still fits its text as soon as it appears, and a DataTable reads its width, cells and scroll state at once when it mounts, so a narrow table paints as cards from its first frame in all four libraries, where it used to paint one frame as a table first. A change of width now reaches PromptInput's height, and the table's layout, one frame later. The table's horizontal scroll watcher, which each adapter had its own copy of, is now `watchHorizontalScroll` in table-core.
- 85b7d59: Clicking a row's own controls no longer opens the row (#281). In Svelte, Vue and Angular, a table with `detail` or `onRowClick` opened the row's details, or called `onRowClick`, for a click on the row's checkbox, its actions button or any other control in it, so the panel came up over whatever the control had just done. A click on a link, button, input, label or any element with a control role now belongs to that control alone, as it already did in React.

  The rule now lives in table-core as `isRowActivationClick(event)`, which all four libraries use. Card mode was already right: there, only the card's title button opens it.

- 85b7d59: A row's checkbox and actions button are now the same elements for as long as the row is showing.
  - **The first click works** (#280). In React, the first press on a row's checkbox or actions button did nothing once the table had measured its cells: the press re-rendered the row with a rebuilt column, which replaced the control under the pointer, so the release landed on a new one.
  - **Focus survives a data refresh** (#270). In React and Angular, replacing `data` with equal rows, as polling or a refetch does, recreated every row's controls and dropped a keyboard user's focus to the page.

  The table builds its selection and actions columns from renderers that never change, and Angular builds the two columns once rather than whenever any option changes. In React, a row now also re-renders when its column definitions change, so a column you rebuild with a new `cell` shows at once.

- 85b7d59: DataTable virtualizes only when it has a height cap, and keeps the focused row rendered:
  - Svelte's table no longer throws past 50 rows. It drives TanStack's `Virtualizer` from runes, so a changed row count or overscan reaches it (#279).
  - Only a table with a `maxHeight`, the table's own or its viewport part's, virtualizes. An uncapped table renders every row plainly, with no virtualizer and no per-row measuring. Setting `virtual` on an uncapped table warns once in development (#282). A table whose height comes only from CSS no longer virtualizes: pass that height as `maxHeight` instead.
  - The viewport part's `maxHeight` counts as a cap in all four. Angular's `uioTableViewport` takes the input too, and `uioDataTable`'s `virtual` is now unset by default instead of `true`.
  - The row holding focus stays rendered while it is scrolled out of the window, so focus is not dropped on the page (#285).

- Updated dependencies [eca40e7]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
  - @ui-organized/table-core@6.5.0
  - @ui-organized/utils@4.2.1

## 6.4.0

### Patch Changes

- 89dce5a: The Angular packages are built with strict null checks, so their published types keep `| null` and `| undefined`. A strict app can bind `[(zoomRange)]` to a `signal<ChartZoomRange | null>(null)`, and a nullable signal to `description`, `syncId` or `view`, without TS2322.

  Inputs bound under another name, such as `[disabled]` and `[readOnly]`, are public, so an app with `strictInputAccessModifiers` (the `ng new` default) can bind them without TS2445.

  In a strict app, `(valueChange)` on Select, Tabs and SegmentedControl now types `$event` as `T | undefined`, which is what it always emitted: the event shares its name with the `value` model, which can be cleared. A handler that takes only `T` needs a guard (`$event !== undefined && pick($event)`).

- 4d0ea70: The data table's selection checkboxes (the header's, each row's and each card's) are named again. Their label went onto the wrapping `<label>` instead of the checkbox input, so screen readers announced every box as "on".
- 53c5ff3: Opening the Columns drawer in Angular moves focus into it on a slow page too. The drawer kept trying for only three frames, so when the page was busy and the drawer showed later than that, focus stayed on the Columns button. It now keeps trying each frame for up to a second, while the drawer is open and until focus is inside it.
- d89bc49: Layout fixes found in the Theme Builder's example app.
  - Sidebar: the nav no longer shows a scrollbar, which took its width out of the collapsed rail and clipped the selected item. Instead, each edge fades while there are more pages past it.
  - Data table: columns no longer get narrower than their content at the table's real cell padding. A scaled-up spacing or a `lg` table used to cut the selection checkbox in half and truncate short headers ("O.."). Each column is now at least its padding plus room for its content, and its header label whole (up to 160px), so the table scrolls sideways instead. Pinned columns stay aligned.
  - Blocks: OnboardingChecklist's check is centred in its circle at any spacing. The Changelog's version column, Checkout's summary, the Locations map and the Reviews summary stick below a sticky HeaderNav rather than under it. The offset is `--block-sticky-offset`, which a page with a taller header can set.

- Updated dependencies [2875f23]
- Updated dependencies [ff1f490]
- Updated dependencies [d89bc49]
- Updated dependencies [2a8597b]
- Updated dependencies [43cce28]
  - @ui-organized/utils@4.2.0
  - @ui-organized/table-core@6.4.0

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

- b6d3ec4: Opening the Columns drawer reliably moves focus into it. Focus is moved in a single attempt after the drawer renders, and occasionally that attempt missed, leaving focus on the Columns button while the drawer was open. If the first attempt misses, the drawer now tries again for up to three frames.
- 4a2d9e5: A sorted column draws its arrow. The header sorted the rows and set `aria-sort`, but its icon stayed empty, and `ng serve` warned that no "sort-asc" icon was registered: the arrow was named with a plain string, which Angular reads as one of your icon set's own names.
- 5aeb53b: `hideableColumns` is documented. It adds a Columns button to the toolbar, which opens a drawer listing the columns people can show or hide, with a grip to move each one when the table is `reorderable` and a width control when it is `resizable`. Its Reset puts visibility, order and widths back. It is off by default; leave a column out of the drawer with `meta.hideFromViewOptions`.

  The `reorderable` docs no longer promise a "Reset column order" item in a Columns menu. The reset is the drawer's Reset, so it is there only with `hideableColumns`.

- 7fbdeba: DataTable: the horizontal scroll arrows now sit right after the search box, not at the end of the toolbar. They come before the spacer, so the spacer gives up the room when they appear, and the table's own controls on the right (actions, sort, filter, export, columns) no longer move. Without a search box, the arrows are the first thing in the toolbar. They still show only while columns are off the edge.
- Updated dependencies [eac425a]
- Updated dependencies [8d35c6a]
- Updated dependencies [8d3f6cb]
- Updated dependencies [2b047ba]
- Updated dependencies [2301365]
- Updated dependencies [9c526b5]
- Updated dependencies [f6b3af2]
- Updated dependencies [7eba10e]
- Updated dependencies [952eab2]
- Updated dependencies [5aeb53b]
- Updated dependencies [11e4ec8]
- Updated dependencies [62a52d0]
- Updated dependencies [b5607b0]
  - @ui-organized/utils@4.1.0
  - @ui-organized/table-core@6.3.0

## 6.2.0

### Patch Changes

- Updated dependencies [d77dcaa]
  - @ui-organized/utils@4.0.1
  - @ui-organized/table-core@6.2.0

## 6.1.0

### Minor Changes

- `UioDataTable` now renders the row detail panel. The `detail` input was accepted before, and rows turned clickable when it was set, but nothing showed the panel they opened. It is the same panel React, Vue and Svelte render: the row's title and description, a pager with its position ("2 of 8"), your `render` and `footer`, and a "Discard unsaved changes?" check when the row has edits. Focus returns to the row when it closes. It is also exported as `UioTableDetailSheet` (`<div uioTableDetailSheet>`) for tables composed from parts.

  Confirming a destructive bulk action now runs it. Before, the confirmation closed and the action never ran.

### Patch Changes

- @ui-organized/table-core@6.1.0

## 6.0.0

### Major Changes

- 83201b5: **Icons use your icon library's own names. Nothing is renamed any more.**

  `<Icon name>` and every `icon` prop now take the name the icon library publishes: `x` and `trash-2` in Lucide, `x-mark` and `trash` in Heroicons. The design system's own vocabulary of 62 renamed icons (`close`, `edit`, `alert-circle` and so on) is gone, along with the 62-icon ceiling it put on what you could name.

  Register the icons you use, once, from the library's subpath. Only what you register reaches your bundle:

  ```ts
  import { registerIcons } from "@ui-organized/react/icons/lucide";
  import { ChevronDown, Trash2, X } from "lucide-react";

  registerIcons({ ChevronDown, Trash2, X }); // "chevron-down", "trash-2", "x"
  ```

  The name is read off the export. The few exports whose digits can't be read back unambiguously, such as `ArrowDown01` (`arrow-down-0-1`), are registered by name instead: `registerIcons({ "arrow-down-0-1": ArrowDown01 })`. Passing a component directly (`<Icon name={X} />`) still works and needs no registration.

  **What doesn't change:** the components' own icons, such as a dialog's close button, a select's chevron or an alert's status icon. They come from the subpath import as before and still follow `IconProvider library`, with no registration.

  **What does change when you switch library:** your own names don't translate, because each belongs to the library you took it from. Register the new library's icons and use its names.

  An unregistered name renders nothing and, in development, logs the names that are registered.

  ### Migrating

  Replace each old name with your library's own. The common ones in Lucide (as `lucide-react@0.x` names them):

  | Was                      | Lucide                            |
  | ------------------------ | --------------------------------- |
  | `close`                  | `x`                               |
  | `edit`                   | `pencil`                          |
  | `trash`                  | `trash-2`                         |
  | `refresh`                | `refresh-cw`                      |
  | `undo` / `redo`          | `undo-2` / `redo-2`               |
  | `check-circle`           | `circle-check-big`                |
  | `alert-circle`           | `circle-alert`                    |
  | `alert-triangle`         | `triangle-alert`                  |
  | `loader`                 | `loader-circle`                   |
  | `home`                   | `house`                           |
  | `grid`                   | `grid-2x2`                        |
  | `unlock`                 | `lock-open`                       |
  | `sort-asc` / `sort-desc` | `arrow-up-a-z` / `arrow-down-a-z` |
  | `sort`                   | `list-filter`                     |

  Names such as `check`, `plus`, `search` and `chevron-down` are already Lucide's own and need only registering. For Tabler and Heroicons, use the names on tabler.io and heroicons.com.

  ### Removed
  - `CANONICAL_ICON_NAMES`, `CanonicalIconName`, `ICON_MAP`, `IconLibraryNames` and `resolveIconName` from `@ui-organized/utils`.
  - `resolveIconComponent` from `@ui-organized/core`. `IconSet.outline` and `IconSet.solid` now hold only the components' own icons.

  ### Added
  - `registerIcons` from each `icons/<library>` subpath, and `registerLibraryIcons(library, icons)` from the main entry for setups that pass `icons` explicitly.
  - `IconName` type, and `toNativeName(library, exportName)`, which shows the name an export registers under.
  - React, Vue and Svelte: `Menu`, `ContextMenu`, `Toggle`, `SegmentedControl`, `Breadcrumb`, `TreeView` and `Navigation` `icon` props accept a component as well as a name, as `Button` and `Tag` already did.
  - React: `useIconConfig` is exported.

- 2a6ea22: **Ten packages move to one version line at 6.0.0.**

  Nine of them have never been published. The tenth, `@ui-organized/react`, was at 5.1.0 and is the reason the shared line starts at 6: a group cannot go backwards, so it takes the highest version in it and moves up together.

  **This is a renumbering, not a breakage — and it is worth being exact about that.** `@ui-organized/react`'s public API is unchanged: nothing was removed from its barrel (96 export lines became 140), its `exports` map is byte-identical, and its peer dependencies are untouched. The only change to its manifest is internal — it now depends on `@ui-organized/core` instead of `class-variance-authority`. If you are upgrading from 5.1.0 and only use `@ui-organized/react`, there is no migration: install, and the same imports resolve to the same things.

  The reason for the major is that **the design system stopped being one library.** Ten packages that ship together and depend on each other by exact version are much easier to reason about on one line than on ten, and the alternative — `react` at 5.2.0 beside `core` at 0.2.0 and `react-table` at 1.0.0 — makes "which versions go together" a question every consumer has to answer from a changelog.

  **What is actually new.** `@ui-organized/core` holds the CSS, the style recipes and the token contract, and the four framework libraries render against it: `@ui-organized/react`, `@ui-organized/svelte`, `@ui-organized/vue` and `@ui-organized/angular`, each with the same 68 components. The data table ships as an engine (`@ui-organized/table-core`) plus one adapter per framework. Every one of those is checked against React's DOM by a parity harness rather than asserted — the four libraries render the same markup, carry the same ARIA and answer the same keys, and the gates that prove it run on every commit.

  `@ui-organized/core` is a **dependency** of each framework library, not a peer, so nobody has a new install step and no import path changed. `@ui-organized/tokens` and `@ui-organized/utils` keep their own version lines: they are consumed by things outside this group.

### Minor Changes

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
- Updated dependencies [4bfb23a]
- Updated dependencies
- Updated dependencies [83201b5]
- Updated dependencies [d35f142]
- Updated dependencies [c5c2036]
- Updated dependencies [93991ae]
- Updated dependencies
- Updated dependencies
- Updated dependencies [83201b5]
- Updated dependencies [2a6ea22]
- Updated dependencies [64db6a0]
- Updated dependencies [63cc837]
  - @ui-organized/utils@4.0.0
  - @ui-organized/angular@6.0.0
  - @ui-organized/table-core@6.0.0
