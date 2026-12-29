# @ui-organized/react

## 6.5.0

### Minor Changes

- 85b7d59: Clipboard, and CodeBlock's copy button, say "Copied" only when the copy worked (#271). When the browser refused clipboard access, such as a page without permission or an iframe without `clipboard-write`, the button still changed to "Copied" over an empty clipboard, in all four libraries, and React, Svelte and Vue left the rejected write unhandled. A refused copy now keeps the button's label, icon and accessible name on the copy state, and nothing is left unhandled.

  To tell the reader, listen for the new error, which receives the browser's reason:
  - React and Svelte: `onCopyError` on `Clipboard` and `CodeBlock`.
  - Vue: the `copyError` event (`@copy-error`) on `Clipboard` and `CodeBlock`.
  - Angular: the `copyError` output on `uioClipboard` and `uioCodeBlock`.

  A successful copy behaves as before: the same `timeout` (3000 ms by default), and `onStatusChange` / `statusChange` is still called with `true` once per copy, now after the text is on the clipboard rather than at the press. The markup is unchanged. React, Svelte and Vue no longer use Ark's Clipboard machine for this. On a page without the async clipboard, the `execCommand("copy")` fallback now counts as failed when the browser says it did not copy.

  `@ui-organized/core` adds a `@ui-organized/core/clipboard` entry (`copyText`, `createCopyStatus`) that the four libraries share.

- 85b7d59: Combobox draws at most 100 matches at once, in every library, and ends a longer list with a row saying "Keep typing to see more results." Typing narrows the rest. Opening one with 5,000 options took up to 6 seconds in Svelte, 2.5 in Vue, 0.8 in React and 0.4 in Angular, and each arrow key up to 0.9 seconds in Vue. It now takes under 50ms in all four (#283). A chosen option past the first 100 is still drawn, after them, so the box shows its label.

  Two new props: `limit` sets how many matches are drawn (`Infinity` draws every one, as before), and `moreMessage` words the row. Core exports `limitMatches`, which all four use, with `COMBOBOX_LIMIT` and `COMBOBOX_MORE_MESSAGE`, and styles the row as `.combobox-popup__more`.

  A Combobox with more than 100 options now opens showing only its first 100. To keep showing every option, set `limit={Infinity}` (Vue `:limit="Infinity"`, Angular `limit="Infinity"`). Past a few thousand options, fetch the matches from a server as the reader types.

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

- 85b7d59: A form's Reset button now puts every form component back to its starting value, in all four libraries (#320). Before, many kept the changed value, and some showed one value while sending another: Svelte's Select showed the starting option and sent the changed one, and Angular's sent an empty string or nothing at all. The starting value is the component's default, or for a controlled or bound one the value it mounted with. The reset reports that value through the component's change callback, even when the component is controlled, so the app's state, a `v-model`, a two-way binding or a form control follows it. FileUpload drops its files and SignaturePad clears its drawing, as a native file input empties. In Angular, a control that belongs to an `NgForm` or a `[formGroup]` is left to that directive's own reset, which has already run.

  The work is done by `trackFormReset`, a new `@ui-organized/core/form-reset` entry. It finds an element's form, keeps the browser's own reset off the component's controls, and calls back a task after the reset, with a cleanup. A cancelled reset does nothing. Components whose zag machine already resets itself are left to it, so nothing is reported twice.

- 85b7d59: NumberField, DatePicker, Combobox and TagsInput take a `formValue` prop, `"text" | "data"`, for what a form receives on submit. `"text"`, the default, is unchanged: the text the field shows. `"data"` sends the value itself:
  - NumberField: the number, `1299.5` rather than `$1,299.50`, or an empty value for none.
  - DatePicker: ISO dates, `2026-03-14` rather than `03/14/2026`. One entry for a single date, the start then the end for a range, and one per date in multiple mode.
  - Combobox: the chosen option's value, `ca` rather than `Canada`, or an empty value for none. Multiple mode already sends one value per choice.
  - TagsInput: one entry per tag, rather than one entry of `react, vue`.

  `"data"` becomes the default in 7.0. The visible input keeps `required`, so an empty required field still blocks the submit.

- 85b7d59: An icon name nobody registered now warns in production too, once a name, in one line that says how to register it. It renders nothing, as before, but used to say so only in development, so an app upgraded from 5.x, still using the design system's old names (`settings`, `alert-triangle`), shipped blank icons with an empty console. Development keeps the longer message that lists the names registered.

  React's README now lists each of the 60 icon names from 5.x as Lucide, Tabler and Heroicons spell them, which is also the name to register each under. The Vue, Svelte and Angular READMEs link to it.

- 85b7d59: ImageCropper now tells the page which part of the picture was chosen (#311). Before, it reported only the crop box, in the box's own pixels. A new callback receives the area, `{ x, y, width, height }` in the picture's own pixels from its top-left corner, rounded to whole pixels however the picture is zoomed or panned, and `getCroppedImage`, which draws that area:
  - React and Svelte: `onAreaChange(area, getCroppedImage)` on `ImageCropper`.
  - Vue: the `areaChange` event (`@area-change`), with the same two arguments.
  - Angular: the `areaChange` output on `uioImageCropper`, carrying `{ area, getCroppedImage }`. The component's `getCroppedImage()` method draws it too.

  `getCroppedImage({ type, quality, maxSize, output })` resolves to a PNG `Blob` by default, or to a data URL with `output: "dataUrl"`, at the area's own size, or scaled down into `maxSize`. It draws the crop as it is when called, and resolves to `null` before the picture loads or for a cross-origin picture served without CORS.

  The area is reported once the crop is laid out on a picture, on load and again for each new `src`, and then at the end of each change: when a drag, resize, pan or pinch lets go, after each key press that moved, resized, zoomed or panned, 150 ms after the wheel stops, and after the page sets `zoom`. It is reported only when the area changed, never during a drag; `onCropChange` still follows a drag as it moves. The four libraries report the same areas at the same moments.

  `@ui-organized/core/image-cropper` adds `trackImageCropperArea` and `readImageCropperArea`, which the four libraries share.

- 85b7d59: A Steps item takes `disabled`: a step that can't be reached yet. Its trigger reads `aria-disabled="true"`, shows a not-allowed cursor and goes nowhere when pressed, but stays in the tab order and keeps announcing its state, which a `disabled` button would stop doing. Being markup, it is in a server render too.

  A linear Wizard uses it for the steps ahead, so a server-rendered Wizard now marks them before any script runs (#252). It used to add `aria-disabled` to the indicator's triggers once mounted, so the server's HTML had none.

- 85b7d59: Tabs that don't fit scroll sideways between two scroll buttons, instead of widening the page (#231). On a 320px screen a row of tabs used to run up to 97px past the edge.
  - The buttons sit at the two ends of the list, 24px square, and appear only while the tabs are wider than the space they have. Each one fades out while there is nothing more to see that way, and keeps its room so the tabs don't jump.
  - They are for a pointer only: out of the tab order and hidden from screen readers, who already move between tabs with the arrow keys. The tab that gets focus, and the selected tab when the page loads, is scrolled into view.
  - Right to left, the start button is on the right.
  - Tabs that fit look exactly as before, and vertical tabs are unchanged.
  - The underline variant draws its rule across the whole row while it scrolls, and a focused tab's ring is drawn inside the tab, where the scrolling list can't cut it off.
  - The tab list now sits in a `div.tabs__header`, which also holds the buttons (`button.tabs__scroll-button`). A stylesheet that targets `.tabs > .tabs__list` should target `.tabs__header > .tabs__list` instead.
  - Blocks that scrolled their own tabs (FeatureTabs, Careers, Portfolio, CollectionHeader, ProfileHeader, ResourcePage) get the buttons too.
  - New entry `@ui-organized/core/inline-scroll`: the measuring and scrolling the four libraries share.

### Patch Changes

- 85b7d59: ColorPicker's `format` takes `hex` and `oklch` in Vue, Svelte and Angular, as it did in React. The trigger's text, every value change and the form value use the notation named, and the fields open on it. Angular's template no longer fails to compile with either.

  Every library now takes an OKLCH `value` or `defaultValue`, its own output included: a controlled React picker, a Vue `v-model` and every Svelte and Angular picker hand that string back in, and parsing it threw. A hex value, which has no alpha, no longer resets the alpha the picker holds when it comes back in.

- 85b7d59: Combobox no longer sends text that isn't one of its options (#325). When focus leaves the box, it shows the chosen option's label again, or empties when nothing is chosen. zag did this only while the list was open, so text left after Escape was sent as if it were an option; Angular never did it. With `multiple`, leaving the box empties its query and keeps the values.

  A multiple Combobox now honours `required` and `disabled` in a form. Its values are hidden inputs, which the browser never validates and which were never disabled. So while nothing is chosen, a `required` one makes its text box required, and a disabled one sends nothing. `aria-required` stays on the box throughout. The rule is `comboboxTextOnLeave` in core.

- 80b4d35: A ContextMenu opened through `open` or `defaultOpen`, rather than by a right-click or a long press, now opens from the start corner of its trigger area, as if the area had been right-clicked there: the top-left corner, or the top-right one under `dir="rtl"` (#363). It used to open focused but out of sight above the window in React, Svelte and Vue, and in the page's top-left corner in Angular. A right-click still opens the menu at the pointer. The corner is shared, in the new `@ui-organized/core/context-menu` entry.
- 85b7d59: DatePicker shows every month `numOfMonths` asks for. Ark counted them all as on show but only the first was drawn, so a range could not reach the second month's days, and paging skipped it. Each month now has its own table, named after its month. In multiple mode the field shows every picked date as a tag, with a "+N" for those that do not fit, where it showed the first alone; the field opens the calendar, and a tag's button removes its date. With `formValue="text"` a multiple DatePicker now sends every date in one entry, `03/14/2026, 03/20/2026`, where it sent the first.
- 85b7d59: `required` now blocks the submit of an empty RatingGroup, SignaturePad, TagsInput or Editable, and the browser can say why.
  - An unrated RatingGroup submits an empty value instead of `-1` (`0` in Angular), so a server no longer reads it as a rating and `required` blocks it.
  - An empty required SignaturePad blocks the submit. Its input was read-only, which leaves it out of validation.
  - The hidden input of a RatingGroup, SignaturePad or TagsInput, and Editable's input while the preview shows, is now visually hidden instead of `hidden`. A blocked submit used to show no message, because the browser cannot focus a `hidden` input. It now focuses the input and shows its message, and the focus moves on to the part a person uses: the checked star, the pad, the tag field, or Editable's input, which opens for typing. The input stays out of the tab order and the accessibility tree.

- 85b7d59: ImageCropper now shows the whole picture, in all four libraries (#310). Before, the image kept its own pixel size inside a full-width box, so a large photo showed only its top-left corner and the crop could not reach the rest. The box now takes the picture's shape: as tall as `size` allows (200, 280 or 360px), or as wide as the field if that runs out first, and centred in the width it leaves. A picture smaller than the box is scaled up to fill it; the crop still reports the picture's own pixels. Until the picture loads, the field keeps a full-width placeholder at the size's height.

  A crop now survives the window narrowing and widening again (#316). Because the box keeps the picture's shape, a resize scales the crop evenly, so a square crop stays square and comes back to its size, where before it shrank for good.

  A new `src` now gets a crop laid out afresh against the new picture's box, as its first load would lay it out, `initialCrop` included. The zoom carries over to the new picture and the pan starts again, centred. In React, Svelte and Vue the cropper's internals are rebuilt for each picture, so a crop box that had focus loses it to the page.

  The work is done by `trackImageCropperFit`, a new `@ui-organized/core/image-cropper` entry, which writes the picture's ratio onto the box as the picture loads.

- 85b7d59: ImageCropper reports its zoom rounded to six decimal places, in all four libraries (#315). Zooming all the way out now lands on exactly 1 rather than 1.0000000000000009, and all the way in on exactly 5, and a step that does not change the rounded zoom reports nothing. The docs for `maxZoom` now give its real default, 5, where they said 3; the behaviour is unchanged.
- 85b7d59: Buttons are now named by the words they show, so a voice-control user can say what they see (WCAG 2.5.3, label in name). In all four libraries:
  - Clipboard's copy button is named by its `copyLabel`, then its `copiedLabel` once copied. It was always "Copy to clipboard", so a label such as "Copy URL" (or any translation) gave the button a name nobody could read off it. An empty label still gets "Copy to clipboard".
  - Popover's close button is named by its own text: "Done" or "Got it" now answer to that word rather than to "close". A close with no text, an icon alone, is named "Close", and an `aria-label` you pass still wins. Angular's `uioPopoverClose` takes `aria-label` as an input for that.
  - Editable's Save button is named "Save". It was named "submit".
  - SignaturePad's clear button is named by its `clearLabel`. It was always "clear signature", which it still is when the label is empty.

  `@ui-organized/core` adds the shared rules (`clipboardTriggerLabel`, `closeTriggerLabel`) and a `@ui-organized/core/content-name` entry that reads the name a control's content gives it.

- 85b7d59: A horizontal Marquee with `autoFill` recounts its copies whenever its root or its content changes width, so the track stays full after the window widens and every library draws the same number of copies (#237). The count came from a measurement zag keeps without re-rendering, so it was whatever the last render had read: a marquee drawn at 1280px and widened to 1920 kept its ten copies and left a gap, and in WebKit Vue and Svelte drew more copies than React. A marquee in a box that shrinks to fit it (an inline-block, or a flex or grid item with an auto width) is as wide as its copies, and stops gaining them once the fill sees that. A vertical Marquee keeps its first measurement, as before, and the duration is still set once, from the first measurement. Copies added later move in step with the first. The counting is shared, in the new `@ui-organized/core/marquee-fill` entry.
- 85b7d59: Seven components now fit a 320px phone screen (#231). Where they already fit, nothing changes.
  - Calendar's day cells shrink to fit, down to 28px.
  - CheckboxCardGroup and RadioCardGroup show fewer columns when the cards would be narrower than 8rem (6rem at the small size). `columns` is now the most they show.
  - A NavigationMenu panel drops to one column when its columns don't fit. In a window too narrow for the whole panel, it now stops 16px from the edge, as intended. It used to be 18px wider than that.
  - PinInput's cells shrink, down to 24px.
  - Toolbar wraps onto a second row.
  - Pagination switches to previous, "Page 3 of 9" and next when its page numbers don't fit. A new `compactLabel` prop sets that text for other languages.
  - Horizontal Steps scroll sideways when they don't fit, and keep the current step in view.

- 85b7d59: Backspace in a PinInput works the same in all four libraries (#307). On a cell with a character, it blanks that cell and stays there. On an empty cell, it moves back and blanks the one before. Previously it removed the cell's character, shifted the rest of the code left and moved back a cell, so correcting the last digit of 418023 and typing 9 sent 41809. Angular documented that shift; it now blanks too. Delete is unchanged. The rule is `pinInputBackspace` in core.
- 85b7d59: A `Tour` opened with a `stepId` at mount now opens under React 19's StrictMode in development. StrictMode mounts each component twice, and the second mount stopped the tour's machine while the tour still counted its step as applied, so it never started again and the first step stayed hidden. Production builds and React 18 were not affected (#211).
- 85b7d59: The four React packages can be imported from a React Server Component (#244). None of them marked itself as client code, so in the Next.js App Router a page that rendered even a `Button` failed: `next dev` answered 500 with "createContext only works in Client Components", and `next build` stopped on "createContext is not a function". Every JavaScript file they ship, CommonJS and shared chunks included, now starts with `"use client"`, so a Server Component can render the components directly, with no wrapper file of its own.

  In a Server Component, only the components work. Every other export is a client reference there: calling a function such as `registerIcons`, `toNativeName` or react-table's `exportRowsToCsv` throws, and a constant such as `DEFAULT_PAGE_SIZE` or `BLOCK_WIDTHS` arrives as a reference, not its value. Props that are functions, such as event handlers, `getRowId` or a column's `cell`, can't be passed from a Server Component either. Use those in a Client Component. Register icons in a Client Component that renders around your app: an icon-set import in a Server Component layout never runs where the components render. Each package's README has a Server Components section. Apps that don't use Server Components see no change.

- 85b7d59: Right-to-left styles follow the page's `dir` after a Vite 8 build (#287). The stylesheets used `:dir(rtl)`, which Lightning CSS, Vite 8's CSS minifier, rewrites for older browsers into a list of `:lang()`s. In an app built that way, mirrored chevrons, Sheet slides, Calendar range bands, DataTable's pinned-column shadows and the other rules followed the page's language: a page with `dir="rtl"` and no right-to-left `lang` stayed unmirrored, and one with `dir="ltr" lang="ar"` mirrored. Angular's own build kept `:dir()` and was unaffected.

  The 22 rules now multiply by `--direction-sign`, which core's `base.css` sets to `1` or `-1` from the nearest `dir` attribute, and which every build leaves alone. It follows `dir` as `:dir()` did, a `dir="ltr"` island inside a right-to-left page included. The one difference: under `dir="auto"` these rules take the parent's direction instead of one read from the text. An app can multiply by `var(--direction-sign, 1)` in its own CSS for the same effect. Stylelint now bans `:dir()` in the library's stylesheets.

  On 6.4 or earlier, set Vite's `build.cssTarget` to `["chrome120", "safari16.4", "firefox121"]` to keep `:dir()` as written.

- 85b7d59: A disabled Range or AngleSlider is no longer sent with its form (#323). Its hidden input was never disabled, in any of the four libraries.
- 85b7d59: Angular's toasts follow the same timing and focus rules as the other three libraries, which are Zag's:
  - The pointer or focus anywhere on the toasts holds every countdown, including a toast added meanwhile, and a hidden page holds them too. They carry on from where they stopped. Focus leaving while the pointer is still on the toasts no longer lets them run out.
  - A toast updated while hovered now closes once the pointer leaves. It used to stay up for good.
  - Alt+T moves focus to the toasts. Closing the focused toast from the keyboard moves focus to the next one, then back where it came from, instead of dropping it on the page.
  - `update()` restarts the countdown only when `type` or `duration` changes, so a new title keeps the time already running. Updating a toast that has gone raises it again, as in the other three. A `"loading"` toast never dismisses itself, and one that never counts down reports `data-paused`.

  In React, Vue and Svelte, `update()` now applies `actionProps`, so an update can add an action such as Undo. An update that leaves `actionProps` out keeps the toast's action.

- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [80b4d35]
- Updated dependencies [eca40e7]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
  - @ui-organized/core@6.5.0
  - @ui-organized/tokens@3.8.0
  - @ui-organized/utils@4.2.1

## 6.4.0

### Minor Changes

- d3733e6: Accordion takes a `headingLevel`, from 2 to 6, in React, Svelte, Vue and Angular. Every item's trigger sits in a heading of that level, so an accordion under an `h3` can set 4 and keep the page's outline in order. It defaults to 3, the level every item had before. Angular exports the `AccordionHeadingLevel` type.

  FAQ passes its Accordion one level below its own title, so the questions now sit under it in the outline. Under the default `h2` title they are `h3`, as before. Under an `h3` title they move from `h3` to `h4`.

- d3733e6: Every Marquee has a pause button, in React, Svelte, Vue and Angular, so its motion can be stopped without a pointer (WCAG 2.2.2).
  - **The button** sits in the marquee's trailing corner, over the surface it fades into, and holds the marquee paused until it is pressed again. It is named "Pause marquee" and "Play marquee" by default. `pauseLabel` and `playLabel` name it for what it holds.
  - **`defaultPaused`** now starts the marquee as if the button had been pressed, so the button offers Play.
  - **`pauseOnInteraction`** still stops the motion while the row is hovered or focused, but only while that lasts. Pressing Play under the pointer plays it. In Angular, hover and focus no longer write the `paused` model, which is now the button's state alone.
  - **Copies are inert.** The copies that fill the loop were hidden from the accessibility tree. Now they are out of the tab order too, so a link in an item is reached once.
  - **Reduced motion** drops the button with the animation, since nothing moves.
  - **Clipping moves to the viewport.** The root no longer clips, so the button can overhang a row shorter than itself with its whole focus ring. A consumer's style that relied on the root's `overflow: hidden` should move to `.marquee__viewport`.

  core exports the default names as `MARQUEE_PAUSE_LABEL` and `MARQUEE_PLAY_LABEL`, and styles the button as `.marquee__control`.

  Testimonials' marquee uses the Marquee's button in place of its own row above the cards, with the same `pauseLabel` and `playLabel`. blocks-core drops the `.block-testimonials__track` and `.block-testimonials__controls` rules.

### Patch Changes

- 451f08e: Tested against the Ark UI a fresh install gets, and requires it: `@ark-ui/react` and `@ark-ui/vue` ^5.40.3, `@ark-ui/svelte` ^5.25.4 (zag 1.49.2). Angular renders what zag 1.49.2 renders:
  - **ColorPicker:** the trigger is labelled by the label and itself (`aria-labelledby="<label> <trigger>"`), and the popup by the label, only when there is a label. A picker without one no longer points `aria-labelledby` at a label that isn't there.
  - **Editable:** with `activationMode` `click` or `dblclick` the preview is a `role="button"` (named by its text, no `aria-label`), and Enter or Space starts an edit.
  - **SignaturePad:** a read-only pad marks its root, control and clear button `data-readonly`, and its clear button does nothing.

- d3733e6: Marquee items now sit one `spacing` apart, as documented. They sat two apart, because the gap between items and a margin on each side of every item added up. The margin is gone in all four libraries.

  Also fixed: every pass of a marquee jumped back by one `spacing`, where one copy of the items met the next. The space between copies is now part of each copy, so a pass ends where the next began.

  In the blocks, LogoCloud's logos stay four `space-06` steps apart, and Testimonials' cards stay `space-06` apart.

- 3409f52: Select: a controlled value of `""` now means nothing is chosen, as it already did in Angular. The placeholder shows in its own colour, and the native select keeps its empty option. Before, `""` counted as a chosen value with no label.
- Updated dependencies [2875f23]
- Updated dependencies [ff1f490]
- Updated dependencies [d3733e6]
- Updated dependencies [d3733e6]
- Updated dependencies [90671da]
- Updated dependencies [d89bc49]
- Updated dependencies [163421f]
- Updated dependencies [d68acd8]
- Updated dependencies [43cce28]
  - @ui-organized/tokens@3.7.0
  - @ui-organized/utils@4.2.0
  - @ui-organized/core@6.4.0

## 6.3.0

### Minor Changes

- 92e258a: AppShell and AppHeader: an application's frame, with a header across the top, a sidebar down the side, and the page in a `<main>` beside them.
  - **`AppShell`:** `header`, `sidebar` and the page as children (Svelte snippets, Vue slots, Angular `[uioAppHeader]` content and an `ng-template[uioAppShellSidebar]`).
    - `layout`: `auto` (the default) shows the sidebar as a rail, and below `breakpoint` (900px) moves it into a sheet from the left. `rail` and `sheet` force one. `onLayoutChange` (Vue `layoutChange`, Angular `resolvedLayoutChange`) reports the layout in use.
    - The sheet: `navOpen` / `defaultNavOpen` / `onNavOpenChange` (Vue `v-model:nav-open`, Angular `[(navOpen)]`), `navTitle` ("Menu") and `portalContainer`. A click in it that goes to a page closes it, and so does crossing back to the rail.
    - `scroll`: `page` (the default), where the document scrolls under a sticky header and the rail sticks beside it, or `main`, where only the main area scrolls inside a parent of fixed height.
    - A skip link to the main area comes first (`skipLinkLabel`, `mainId`).
  - **`AppHeader`:** `logo`, `nav` and `actions` (Angular `[uioAppHeaderLogo]`, `[uioAppHeaderNav]`, `[uioAppHeaderActions]`) and `menuLabel` ("Open navigation"). In the sheet layout it leads with the menu button and leaves `nav` out.
  - **Server rendering:** `auto` renders a rail on the server and on the first client render, then switches once it has measured the viewport, so a hydrating page matches its markup. A stylesheet guard hides the rail on a narrow screen until then.
  - **Sidebar:** inside an AppShell's sheet it is always expanded and has no collapse toggle. Outside one nothing changes. Core exports `isSidebarNavigation`, the check for a click that goes to a page.
  - **Angular `UioSheet`** gains `panelClass`, a class for the panel itself.

- cd991ea: Attachment, and upload state on FileUpload.
  - **Attachment** shows a file as a row or a chip.
    - **Content:** its name and size (formatted, such as 4.2 kB).
    - **While uploading:** a progress bar named for the file.
    - **On failure:** the error, plus a retry button.
    - **`href`** makes the name a download link.
    - **Actions:** remove and retry are `onRemove` and `onRetry` in React, Svelte and Vue (Vue binds `@remove` and `@retry`). In Angular they are `removable` + `(remove)` and `retryable` + `(retry)`, as on Tag.
  - **FileUpload** takes `fileStatus(file)`, which returns `{ progress, error }`. The caller does the uploading.
    - While a file uploads, its row shows the progress bar.
    - A failed row shows the error and a retry: `onRetry` in React, Svelte and Vue, or `retryable` + `(retry)` in Angular.
    - Without `fileStatus`, rows render exactly as before.
  - **Core** exports `formatFileSize` and `clampProgress`.

- 00c722e: Avatar gains a status dot and a verified badge. AvatarGroup and AvatarLabel are new.
  - **Avatar**
    - `status` (`online`, `away`, `busy` or `offline`) draws a presence dot in green, amber, red or grey.
    - `verified` draws a check badge in the brand colour.
    - Each is an image named by `statusLabel` (default "Online" and so on) or `verifiedLabel` (default "Verified").
    - An avatar without either renders exactly as before. Only one with an indicator lets its overflow show, so the dot can sit on its edge.
    - `--avatar-ring` sets the ring around an indicator for a different surface.
  - **AvatarGroup** (`div[uioAvatarGroup]` in Angular) shows overlapping avatars from an `items` array, with a `+N` once `max` is reached.
    - `max` counts the `+N` as one of its slots.
    - The group is named by `label`, and the count by `moreLabel`.
  - **AvatarLabel** (`div[uioAvatarLabel]`) shows an avatar with a name and a line of supporting text.
    - The avatar is hidden from assistive technology, because the name sits beside it.
    - Its status or verified badge is announced after the name instead.

- 91e5fce: Calendar is exported, with presets; DateRangeInput takes presets too.
  - **`Calendar`.** A month grid on its own.
    - **Values:** ISO `YYYY-MM-DD` strings, as on DateInput and DateRangeInput. `mode` is `single` (the default) or `range` (a `DateRangeValue`).
    - **Props:** `min`, `max`, `numMonths`, `weekStartsOn`, `variant` (`plain` or `card`) and a `footer` for actions such as Cancel and Apply.
    - **Angular:** `div[uioCalendar]`, with separate `value` and `range` models and a `[uioCalendarFooter]` row.
  - **`presets`.** A column of shortcuts before the grid.
    - **Values:** a fixed date, a fixed range, or a name resolved against today: `today`, `yesterday`, `last7Days`, `last30Days`, `thisWeek`, `lastWeek`, `thisMonth`, `lastMonth`, `thisQuarter`, `lastQuarter`, `thisYear`, `lastYear` and the other `last…Days`.
    - **Behaviour:** each preset is a toggle button, pressed while the selection is exactly its range. A preset outside `min`/`max` is disabled. Picking one moves the view to its month.
  - **DateRangeInput.** It takes the same `presets`. Picking one fills both ends and closes the popover.
  - **Core.** `resolveDatePreset`, `presetWithin`, `startOfWeek` and `endOfMonth` are exported.
  - **Internal rename.** The day grid DateInput, DateTimeInput and DateRangeInput are built on is now `CalendarGrid`. It is still internal, and its DOM is unchanged.

- c983572: Marker, a line in a conversation that isn't a message: a date that splits the log, an event such as a status change, or a state such as someone typing.
  - `variant` is `default` (plain text), `border` (the text in an outlined pill) or `separator` (the text between two rules, for a date). A separator is not `role="separator"`, so its text is read.
  - `align` is `center` (the default) for events and dates, or `start` or `end` for one side's state.
  - `icon` goes before the text. It's decorative.
  - `live` makes it `role="status"`, to announce changes to its text. Leave it off inside a `role="log"`, which already announces what's added.
  - `pending` shimmers the text in the reading direction while the state lasts. With reduced motion it's plain text.
  - Angular: `<div uioMarker>`.

- 952ca8b: MessageScroller, a chat log that keeps to the newest message while the reader is there.
  - New messages, a streamed reply or an image loading scroll the log down with them, but only while the reader is at the newest message.
  - Scrolling up by any means (the wheel, a touch, PageUp or Home, the scrollbar) lets go, and the log stays where the reader put it. A "Jump to latest" button appears; it, or scrolling back down, takes the log back to the end. The button returns focus to the log.
  - It's a named, focusable region (`label`, "Messages" by default) holding a `role="log"`. `streaming` makes the log `aria-busy`, so a screen reader reads a streamed reply once it's whole.
  - `autoScroll` (true by default) turns following off. `defaultPosition` is `end` (the default) or `start`, for a transcript read from the top. `jumpLabel` names the button. `onAtEndChange` reports when the log reaches its end or leaves it (Vue `atEndChange`, Angular `(atEndChange)`).
  - It never grows past a container that has a height: the log scrolls inside it instead. To fill that height while the log is short, give it `height: 100%` (or `flex: 1` in a column); in a container with no height, give it a height or a max-height of its own. `--message-scroller-gap` and `--message-scroller-padding` set the spacing.
  - Angular: `<div uioMessageScroller>`.
  - Core: the behaviour is `createStickToBottom` from the new `@ui-organized/core/chat` entry, which all four libraries share.

- 2d5567e: Message, MessageGroup and Bubble, the first of the chat components: a turn in a conversation, a run of turns from one sender, and the text in a shape that points at whoever said it.
  - **Message:** an `avatar` beside a `header` (the author and the time), the content and a `footer` (actions, or a delivery status). `align` is `start` for the other party and `end` for your own messages. It follows the reading direction, so under `rtl` `end` is on the left.
  - **MessageGroup:** consecutive messages from one sender. The avatar is drawn once, beside the last message, and the header once, above the first. The Messages inside take the group's `align`.
  - **Bubble:**
    - `variant` is `neutral` (the default), `brand` for your own messages, `outline`, `ghost` or `error`. `ghost` is unfilled and runs the full width, for an assistant's long replies.
    - It takes its side from the Message, and its tighter corner points at the avatar.
    - `reactions` sits under it.
    - It's at most 80% of the message's column. To change that, set `--bubble-max-width` on the bubble.
  - **Angular:**
    - `<div uioMessage>`, `<div uioMessageGroup>` and `<div uioBubble>`;
    - slots `[uioMessageAvatar]`, `[uioMessageHeader]`, `[uioMessageFooter]` and `[uioBubbleReactions]`.

- 6571dc8: PromptInput, a composer for a chat.
  - The text field starts one line tall and grows with what's typed, up to `maxRows` lines (8 by default), then scrolls.
  - Enter sends and Shift+Enter adds a line. The Enter that ends an IME composition (Japanese, Chinese, Korean input) never sends, and neither does blank text. Once sent, the field clears itself.
  - `status` takes the AI SDK's `useChat` statuses: `ready`, `submitted`, `streaming` and `error`. While a message is submitted or a reply streams, the send button is Stop (`onStop`) and Enter does nothing; `error` sends again.
  - The send button keeps focus when it turns into Stop and back. With nothing to send it is `aria-disabled`, not `disabled`, so a keyboard user on Stop isn't dropped to the document when the reply ends.
  - `attachments` sit above the text and `tools` at the start of the row beside the button. A press on the composer's own surface moves focus to the field.
  - `value`/`defaultValue`/`onValueChange` (Svelte `bind:value`, Vue `v-model`, Angular `[(value)]`), `onSubmit` (Vue `@submit`, Angular `(submitted)`), `label` ("Message" by default), `placeholder`, `name`, `submitLabel`, `stopLabel` and `disabled`. React's `ref` reaches the textarea.
  - Angular: `<form uioPromptInput>`, with `uioPromptInputAttachments` and `uioPromptInputTools` for the slots.
  - Core: `autosize` joins `createStickToBottom` in `@ui-organized/core/chat`, and `isPromptSubmitKey`, `isPromptBusy`, `canSubmitPrompt` and `pressFocusesPrompt` are in the main entry.

- 3c85868: Trace and TraceStep, the steps an assistant took on its way to a reply.
  - `Trace` is an ordered list. Each `TraceStep` has a `title`, an optional `description`, and a `status`: `pending` (an empty ring), `running` (a spinner, with the title shimmering), `done` (a check) or `error` (the error glyph). `icon` names the tool a done or pending step used.
  - The glyph is decorative: the status is read after the title in words, `statusLabel` to translate it ("Pending", "Running", "Done" and "Failed" by default).
  - A step with children is a Collapsible: its title is the trigger and the children are the panel. A running step opens on its own and closes again when it's done, until the reader opens or closes it themselves, after which their choice holds. `open`/`onOpenChange` (Svelte `bind:open`, Vue `v-model:open`, Angular `[(open)]`) control it, and `defaultOpen` starts it open.
  - Angular: `<ol uioTrace>` and `<li uioTraceStep>`, with the details in an `<ng-template uioTraceStepDetails>`.
  - Core: `traceStyles`, `traceStepStyles`, `TRACE_STEP_STATUS_LABELS` and `traceStepOpen`, the open-state rule all four libraries share.

- 55d26ed: CodeBlock: code to read and copy, with a header holding a title, the language and a copy button (the library's Clipboard).
  - **Highlighting is yours:** pass `highlight(code, language)` returning HTML. Shiki's `codeToHtml` output works as is, and its css-variables theme takes the block's colours, which are component-local `--code-*` properties defaulting to semantic tokens. Without a highlighter the code is plain text. The HTML is inserted as is in every library, so pass only a highlighter that escapes the code.
  - **Props:** `lineNumbers` (drawn by a CSS counter, so never copied), `highlightLines` (`"1,3-5"` or an array), `diff` (lines starting `+` or `-`), `wrap`, `maxHeight`, `variant` (`default`, or `terminal`, dark on any page), `copyable`, `copyLabel` and `copiedLabel`.
  - **Layout:** a long line scrolls inside the block and never widens what holds it.
  - **Angular:** `<div uioCodeBlock [code] [highlight]>`. Its highlighted lines are set through the renderer rather than `[innerHTML]`, whose sanitizer would strip the colours.
  - **Core:** the pure line helpers (`buildCodeLines`, `splitHighlightedLines`, `parseLineSpec`, `diffKindOf`) are exported.

- 721d19e: CommandMenu, and Kbd.
  - **CommandMenu** is a search box over a list of commands, in a dialog near the top of the screen.
    - **Behaviour:** typing narrows the list by label or `keywords` and highlights the first match. The arrows move through it, wrapping at the ends; Enter or a click runs a command.
    - **Commands:** `group` lists a command under a heading, `icon` and `shortcut` draw beside it, and `disabled` keeps it listed but unable to run.
    - **Props:** `onSelect` is called with the command's `value`. `closeOnSelect` (on by default) closes the menu afterwards. The query resets each time it closes.
    - **`hotkey`**, such as `"mod+k"`, toggles it from anywhere on the page. It is off unless set. A shortcut with no modifier never fires while someone is typing in a field.
    - **Focus** stays in the search box, a combobox whose active descendant is the highlighted command. Escape closes the menu and returns focus.
    - **Per library:** React and Svelte take `open` / `onOpenChange` / `onSelect`. Vue uses `v-model:open` and `@select`. Angular is `<uio-command-menu [(open)] (select)>`.
  - **Kbd** draws a key, or a shortcut as a row of keys: `keys={["mod", "k"]}`, or one key as children. `mod` is ⌘ on a Mac and Ctrl elsewhere, and a key drawn as a symbol carries its spoken name. `platform` is `auto` by default: `other` on the server and first render, then the reader's own. Angular is `<kbd uioKbd>`.
  - **Angular's UioDialog** takes `label` (an accessible name for a dialog with no title) and `contentClass`.
  - **Core** exports `detectPlatform`, `formatKey`, `parseHotkey`, `hotkeyKeys`, `matchesHotkey`, `isTextEntry`, `createContains` (the locale-aware filter Combobox and CommandMenu share), and the CommandMenu helpers `filterCommandItems`, `groupCommandItems`, `orderCommandItems` and `firstCommand`.

- b50eb13: Control icons are smaller: `CONTROL_ICON_SIZE` is now 14, 16 and 18 px for `sm`, `md` and `lg` (was 16, 20 and 24). The icon now follows the label rather than the control's height, which puts it in line with shadcn/ui at the heights the two share. At `lg` the old 24 px icon stood half again as tall as its 16 px label. Every component that reads the map changes with it: Button, Toggle, Input, Select, Combobox, SearchInput, PasswordInput, NumberField, DateField, DatePicker, DateRangeInput, ColorPicker, FileUpload, Listbox, RatingGroup, TreeView and Clipboard, plus the month and year menus in Calendar's header. Icons with a fixed size of their own, such as the clear and remove crosses and TreeView's branch chevron, are unchanged.

  Spinner's `sm`, `md` and `lg` follow the same edges (14, 16 and 18 px), so a loading button's spinner still fills the icon's slot exactly. The ring stays 2 px thick. `xl` is unchanged at 40 px.

- bca0cda: DescriptionList and DescriptionListItem: terms and their details, such as a record's fields.
  - **Content:** pass `items` (`{ term, details }[]`) for plain data, or `DescriptionListItem` children (a `term` plus details as content) for details that need markup. Items render before any children.
  - **Columns:** every term lines up in one column, through CSS subgrid, however long its neighbours are. The column's width is the component-local `--description-list-term-width` (default `max-content`).
  - **Props:** `layout` is `inline` or `stacked`, `size` is `sm` or `md`, and `divided` draws a rule between rows.
  - **Angular:** `<dl uioDescriptionList [items]>` and `<div uioDescriptionListItem term>`.

- 5d101f4: Drawer: a panel along the bottom edge, dismissed by swiping it down, by Escape, by the backdrop or by its close button.
  - **Parts:** `Drawer`, `DrawerTrigger`, `DrawerContent`, `DrawerTitle`, `DrawerDescription`, `DrawerFooter` and `DrawerClose`, mirroring Sheet. The title, description, footer and close button use the Dialog's chrome.
  - **Swipe:** drag the grabber, or the content once the pointer moves clearly downward (never from a text field, and not while the content is scrolled down). On release it closes past halfway, or with a downward fling, and otherwise springs back. The backdrop fades with the drag, and a fling shortens the exit.
  - **`DrawerContent`:** `showGrabber` and `showClose` (both on by default), `draggable` (whether the content as well as the grabber drags) and `container`.
  - **Motion:** slides in and out on keyframes; under reduced motion it fades instead.
  - **React, Svelte and Vue** are built on Ark's drawer. **Angular** (`<uio-drawer>`, with `uioDrawerTrigger`, `uioDrawerTitle`, `uioDrawerDescription`, `uioDrawerFooter` and `uioDrawerClose`) runs the same swipe arithmetic, which core exports as `drawerShouldDismiss`, `drawerReleaseVelocity` and friends, ported from zag. Its close waits for the exit animation, as Ark's presence does.
  - v1 opens from the bottom only, with one resting position.

- 8d3f6cb: EmptyState, in all four libraries. It shows what to put where content would be but isn't: an icon or illustration, a title, a sentence on why, and the actions that fill the space.
  - `icon` draws a neutral FeaturedIcon sized to the empty state. The `media` slot overrides it, for an illustration.
  - `actions` is a slot. In Angular it is `div[uioEmptyStateActions]`, and media is `div[uioEmptyStateMedia]`.
  - `size` is `sm` for a table cell or card, `md` for a panel, or `lg` for a page.
  - The title is a paragraph unless you set `headingLevel` (1 to 6), so the default never breaks a page's heading outline.

  The tables' empty state is now this component at the small size, so all four `TableEmpty`s look the same as an EmptyState elsewhere. `TableEmpty` and the `empty` table option both gain an `icon`.

- fe36c60: FeaturedIcon: an icon in a tinted circle or square, in all four libraries (`UioFeaturedIcon` on a `<span>` in Angular). It is the anchor for empty states, dialog headers, feature grids and metric cards.
  - `variant` is the colour: `brand`, `neutral`, `success`, `info`, `caution` or `error`.
  - `appearance` is the treatment: `subtle` (a tint, the default), `solid` or `outline` (no fill, two faded rings).
  - `shape` is `circle` or `square`, and `size` is `sm`, `md`, `lg` or `xl` (32 to 56 px, holding a 16 to 28 px icon).
  - It is decorative by default. A `label` makes it an image with that name.

  The brand colour adds no theme tokens, so a theme exported before this release keeps working and `@ui-organized/react-vite` has nothing new to ask for. Its tint is the brand fill at 12% over the surface, and its icon colour is that fill mixed halfway toward the primary text colour. That pair holds at least 6:1 for every brand colour the Theme Builder offers, in both modes.

- 1c30557: Input takes icons and add-ons.
  - **`startIcon` and `endIcon`** draw an icon inside the control, as SearchInput's search glass does.
  - **`startAddon` and `endAddon`** sit beside the control inside one border.
    - Either can be text, such as `https://` or `.com`.
    - Either can be a control of its own, such as a ghost `Select` or a `Button`.
    - Slots by library: React takes any node; Svelte takes a string or a snippet; Vue takes a string prop or the `#start-addon` and `#end-addon` slots; Angular takes a string input or a projected `[uioInputStartAddon]` / `[uioInputEndAddon]`, where the element is the slot itself.
  - **The shell takes the control's states.** That covers its border, background, height, hover, focus ring (including the quieter pointer-focus border), invalid and disabled.
    - The control's own surface is dropped inside it.
    - A focused Select or Button in an add-on draws its own ring.
  - **Text add-ons describe the control.** A screen reader reads `https://` and `.com` with the field. They are joined to the helper and error text Ark already describes it by, not put in their place.
  - An Input without add-ons renders as before. SearchInput, PasswordInput and NumberField are unchanged.

- 77cc282: Item and ItemGroup: a row with media, a title and a line of description, and actions at the end, such as a settings list or a list of people.
  - **Content:** `title`, `description`, an `icon` (drawn in a tile) or any `media` (such as an Avatar), and `actions` (such as a Switch or a Button).
  - **Links:** `href` (with `target` and `rel`) makes the whole row follow the link. It is a stretched link in the title, never an `<a>` around the row, so the actions stay their own controls above it. For a router link, React takes `linkRender` (cloned with the title), Vue `linkAs` and `linkProps`, and Angular a projected `<a uioItemLink>`.
  - **Props:** `variant` is `plain`, `outline` or `muted`; `size` is `sm` or `md`; `headingLevel` renders the title as a heading; `titleId` and `descriptionId` let a control be named or described by the row.
  - **ItemGroup:** a list (`role="list"`, each Item a list item), `divided` by default, and `variant="outline"` to put the rows in one frame.
  - **Angular:** `<div uioItem>` with `[uioItemMedia]`, `[uioItemActions]` and `a[uioItemLink]`, inside `<div uioItemGroup>`.

- e8e642b: `multiple` on Select and Combobox.
  - **What it shows:** the chosen values as removable tags on one line. Those that do not fit fold into a "+N" tag, and a clear button removes them all. The field keeps its height.
  - **Select:** the list stays open while choosing. The trigger still reads out every chosen value, and the tags are hidden from screen readers so nothing is announced twice. A ghost Select is single only.
  - **Combobox:** picking toggles a value, clears the query and keeps the list open. Backspace in an empty box removes the last value.
    - The values are submitted as one hidden input each under `name`, because the text box holds the query.
    - A multiple Combobox cannot be `required`.
  - **Values per library:**
    - React takes `string[]` on `value`, `defaultValue` and `onValueChange` when `multiple` is set.
    - Svelte's Select and Combobox are now generic over `multiple`, so `bind:value` is a `string[]` when it is set.
    - Vue keeps `v-model` a `string` and carries the values on `v-model:values` (with `defaultValues` and `@values-change`), so existing typed `@value-change` handlers are unaffected.
    - Angular has a separate `values` model, as on Calendar's `range`, and its form control reads and writes `string[]`.
  - **`clearLabel`** names the clear button. It defaults to "Clear all".
  - **Core** exports `fitTagCount`, `measureTagRow` and `TAG_MORE_WIDTH`, the overflow maths all four share.

- 8f00213: NavItem and NavSubItem take an `href`, and render a real `<a>` for it, so a sidebar's pages can be opened in a new tab, bookmarked or copied. `target` and `rel` pass through to the link.
  - Disabled, the link drops its `href` and is marked `aria-disabled`, so it can't be followed or reached with Tab.
  - An item showing its sub-list stays a button, because a click opens the list. On a collapsed rail, where the list is hidden, the item is the link.
  - With a client-side router, keep the `href` and, in the click handler, call `preventDefault()` and navigate for a plain click (one with no modifier key), so a new tab still opens the page. SvelteKit follows the link on its own.
  - Angular: `<div uioNavItem [href]>`, `<a uioNavSubItem [href]>`, or `href` on a `NavSubItem` in `subItems`. Set the sub-item's link with `href` rather than `routerLink`, which writes `href` too.
  - An AppShell's sheet already closes when a link in it is followed.
  - Core: link rows get the same look as button rows, and a disabled link the disabled look.

- dcfc002: NavigationMenu: a site's top navigation, with triggers that each open a panel of links and links that go straight to a page.
  - **Parts:** `NavigationMenu` (`value`, `defaultValue`, `onValueChange`, `openDelay` 200, `closeDelay` 300), `NavigationMenuItem` and `NavigationMenuLink`.
  - **`NavigationMenuItem`:** `value` (required, as it ends up in ids) and `label`. With `href` (and `current`) the item is a link in the bar; otherwise a trigger whose panel holds the item's children, laid out in `columns` (1 to 3). With no `label`, its only content is a `NavigationMenuLink`, which is how a router link sits in the bar.
  - **`NavigationMenuLink`:** `href`, `current`, `closeOnClick`, and in a panel an optional `icon` and `description`. Router links: React `render`, Vue `as`, Angular `a[uioNavigationMenuLink]` (the host is the anchor, so `routerLink` goes on it).
  - **Behaviour (zag's):** a mouse hover opens a panel after `openDelay`, or at once when another is open, and leaving closes it after `closeDelay`; a click toggles it. Left, Right, Home and End move along the bar without wrapping, ArrowDown enters an open panel, and Escape, a press outside or focus leaving the menu closes it, returning focus to the trigger when it was inside the panel. Following a link closes it.
  - **Panels** render inline under their item and are `hidden` while closed, so their links are server-rendered.
  - **React, Svelte and Vue** are built on Ark's navigation menu. Svelte and Vue import it from its subpath (`@ark-ui/svelte/navigation-menu`, `@ark-ui/vue/navigation-menu`), as neither Ark build lists it in its main entry. React renders a panel from the menu's own props rather than through Ark's `Content` part, which reads `document` while it renders and so cannot render on the server. **Angular** (`nav[uioNavigationMenu]`, `div[uioNavigationMenuItem]`, `a[uioNavigationMenuLink]`) runs the same machine by hand.
  - v1 has no viewport, indicator or arrow, opens horizontally only, and does not collapse on a narrow screen.

- 480a80a: PageHeader, SectionHeader and SectionFooter.
  - **PageHeader** is the top of a page.
    - **Content:** a breadcrumb trail, the title and description, the page's actions, and an optional row of tabs whose panels hold the page body.
    - **Layout:** the actions sit beside the title and wrap below it in a narrow container, without a media query.
    - **Props:** `size` is `md` (app pages) or `lg` (docs and landing pages). `headingLevel` defaults to 1. `divided` draws a rule under the header.
    - **Not a landmark:** the root is a plain block, so a page keeps the one banner its app header provides.
  - **SectionHeader** does the same one level down: title, description and actions, with `size` (`sm` | `md`), `align` (`start` | `center`), `headingLevel` (default 2) and `divided`.
  - **SectionFooter** closes a section, with a status line at the start and actions at the end.
  - **Slots per library:** React takes props; Svelte, snippets; Vue, slots. Angular uses `div[uioPageHeader]` with `[uioPageHeaderBreadcrumbs]`, `[uioPageHeaderActions]` and `[uioPageHeaderTabs]`, and likewise for the other two.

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

- 42a6fbb: SectionHeader takes an `eyebrow` and a marketing size.
  - **`eyebrow`**: a word or two above the title naming the section's topic, such as "Pricing". It renders as `p.section-header__eyebrow` before the heading, in the link colour.
  - **`size="lg"`**: for marketing sections. The title is display-medium and balances its lines, the description is body-large and up to 40rem wide, and the eyebrow is body-large.
  - All four libraries take `eyebrow` the way they take `description`: a prop in React, Svelte and Vue, and the `[eyebrow]` input on Angular's `div[uioSectionHeader]`.

- d8cdd55: SectionHeader: type hooks. Each part reads `--section-header-{eyebrow,title,description}-{font-family,font-size,font-weight,line-height,color}`, so a page can give every header its own type, at every size, without overriding the parts' classes. They are CSS only, so all four libraries have them. Nothing declares them: set them on `:root`, a page wrapper or one header, and they reach every header inside. Unset, each part keeps its size's text class exactly. core exports the list as `SECTION_HEADER_HOOKS`, and its `token-contract.json` lists them under `hooks`, apart from the tokens a theme must supply. The blocks' heading rules read the title's size and line height too, so a page's title size holds inside a block.
- de72082: RadioCardGroup and CheckboxCardGroup: radio and checkbox choices as cards.
  - **What each card is:** a title, an optional description and an optional icon. The card is the control's `<label>`, so the whole card is the target.
  - **Props:**
    - `options` (`{ value, label, description?, icon?, disabled? }`)
    - `label`, and `columns` (1 to 4)
    - `size` (`sm` or `md`)
    - `indicator`, which puts the radio or check box at the `start` or `end`
    - `disabled`, `name`, and `error` (a message, or `true`)
  - **Values:** RadioCardGroup takes one `value`. CheckboxCardGroup takes `value: string[]` and is built on Ark's checkbox group.
  - **Accessibility:** each input is named by its title alone and described by its description. An error message describes the whole group.
  - **Angular:** `div[uioRadioCardGroup]` and `div[uioCheckboxCardGroup]`, both form controls.
  - **Selective CI:** the card styles are shared in `SelectionCard/SelectionCard.css`, and a change to that file selects both card groups in CI.

- 112678d: Spinner, and a Button that can load, link and sit in text.
  - **Spinner** is new in all four libraries (`UioSpinner` in Angular). It's a ring in the current text colour, in four sizes: sm, md and lg match a control's icon (16, 20 and 24 px), and xl (40 px) is for a region loading on its own. Standalone it is a `status` region named by `label`; mark it `decorative` when something nearby already announces the work. Under a reduced-motion preference it turns slowly rather than stopping.
  - **Button `loading`** shows a spinner in the icon's place, or at the leading edge when there is no icon. The button keeps its focus and its label, is marked `aria-busy` and `aria-disabled` rather than `disabled`, and ignores clicks, so a submit button can't submit twice.
  - **Button `href`** (React, Svelte, Vue) renders a real `<a>` with the button's appearance, passing `target`, `rel` and `download` through. Disabled or loading, the anchor drops its `href` and is marked `aria-disabled`. In Angular, write `<a uioButton href>` as before; `loading` works on it too.
  - **Two new intents**, `link` and `link-neutral`: brand-coloured and secondary-text actions with no box, padding or fixed height, underlined on hover, for an action inside a sentence, a card footer or a row of metadata.

- b7a3c26: Stat: one number and what it means, such as a dashboard's headline figures.
  - **Content:** `label`, `value` (already formatted), and optionally `delta`, `description` and a `chart` slot for a small chart under the numbers, such as a Meter.
  - **Change:** `trend` (`up`, `down` or `flat`) draws the arrow in the delta, and `sentiment` (`positive`, `negative` or `neutral`) sets its colour. Sentiment defaults from the trend, up positive and down negative, so set it for a figure where up is bad news.
  - **Accessibility:** the arrow is decoration; the direction is also written out, visually hidden, before the delta. `trendLabel` replaces the default "Increase", "Decrease" or "No change".
  - **Props:** `variant` is `card` (on a Card's surface) or `plain`, and `size` is `sm`, `md` or `lg`.
  - **Angular:** `<div uioStat label value>`, with the chart projected as `<div uioStatChart>`.

- 7eba10e: Surfaces retuned to shadcn/ui's contrast, and correct for every neutral.
  - Dark mode: `--color-surface-base` moves from `grey.2400` to `grey.2300`, so the page sits 1.10:1 under the cards (was 1.17:1). `--color-surface-secondary` moves from `grey.2300` to `grey.2100`, one step lighter than the cards, like shadcn's `muted`. Code blocks, table headers and Kbd now lift off a card rather than sinking into it.
  - Light mode: `--color-surface-base` moves from `grey.400` to `grey.200`, a faint page under white cards. Primary and secondary are unchanged.
  - Secondary is now one step toward the text colour from primary in both modes. Every text, focus and chart pair still clears its WCAG floor on all three surfaces, for every brand, neutral and tint strength.
  - Tinted neutrals hold grey's lightness exactly. `generateNeutralRamp` used to darken the light steps by up to 0.02 to fit more chroma, which made a tinted light theme darker than a grey one. It now clamps chroma to the gamut instead, so every neutral produces the same surface contrast. `MAX_LIGHTNESS_GIVE` is now 0 and deprecated.
  - `MIN_NEUTRAL_TINT` drops from 20% to 10% of `MAX_NEUTRAL_TINT` (0.009 to 0.0045), so the Theme Builder's tint strength goes down to 10%, about as quiet as shadcn's zinc and stone.
  - CodeBlock's header rule uses a new `--code-divider` property, a translucent wash, so it stays visible on the new dark secondary.

- 59254b0: Tabs take a look and counts; Divider takes a label.
  - **Tabs `variant`:**
    - `underline` is the default and today's look.
    - `pill` fills the selected tab with the brand tint.
    - `bordered` sits the tabs in a track with the selected one raised.
    - All three work in both orientations.
  - **Tabs `count` on an item** renders a small pill after the label. It is visible text, so it is read as part of the tab's name.
  - **Divider label:**
    - **How you give it one:** children in React, Svelte and Vue; content plus the `labelled` attribute in Angular, since a directive can't see its content.
    - **What it does:** makes a divider that holds text or a control between two rules, with `labelPosition` set to `start`, `center` or `end`. A labelled divider is horizontal.
    - **Why it isn't a separator:** a separator's children are presentational, so the label would not be read.

- 69ded75: Tag gains colours, an appearance, a pill shape, a dot and a remove button. TagGroup is new.

  **Tag**
  - `variant` gains `brand`, which follows the theme, and `neutral`. Brand's subtle colours are derived from tokens every theme already has, so no theme needs re-exporting.
  - `appearance` is `solid` (the default), `subtle` or `outline`.
    - `emphasized` is deprecated: `true` maps to solid and `false` to subtle, and `appearance` wins when both are given.
    - Existing Tags render the same DOM as before.
  - `shape` is `square` (the default) or `pill`.
  - `dot` adds a leading status dot.
  - A remove button now follows the label. It is spelled as on Chip in each library: React `onRemove`, Svelte `onremove`, Vue `removable` with `@remove`, Angular `removable` with `(remove)`. Each takes a `removeLabel`.

  **TagGroup** (new in all four libraries; `a[uioTagGroup]` or `span[uioTagGroup]` in Angular) is the announcement pill. It holds a short tag and a message, such as "New ▸ We've shipped dark mode".
  - `variant`, `size` (`md` or `lg`) and `tagPosition` (`leading` or `trailing`).
  - With `href`, the whole pill is one link with a trailing chevron.
  - It is one pill, not a list of tags.

- 55aba20: Tour ends with a Done button.

  A step that names no `actions` gets Back and Next. The last step used to show Back and a disabled Next, so the only way to finish was the close button. It now shows Back and Done. Done is the primary button and ends the tour, reported as a step change to `null` like any dismissal.

  Rename it with the new `doneLabel` prop (default `"Done"`):

  ```tsx
  <Tour steps={steps} stepId={stepId} onStepChange={setStepId} doneLabel="Start building" />
  ```

  A step that sets its own `actions` is unchanged. `@ui-organized/core` exports the default row as `defaultTourActions(steps, stepId, doneLabel)`.

- 7bb55ed: VideoEmbed: a video behind its poster.
  - **How it loads.** Nothing loads until the reader presses play. The poster button then swaps in a `<video controls>` for a file, or an `<iframe>` for a player page. The type is inferred from `src` (`.mp4`, `.webm`, `.ogg` and `.mov` play in `<video>`), or set with `type`.
  - **Lightbox.** `lightbox` plays it in a full-screen Dialog instead.
  - **Background.** `background` is a muted, looping, decorative video. It is hidden from assistive tech and stays on its first frame under reduced motion.
  - **Other props.**
    - `poster`
    - `aspectRatio` (default `16 / 9`)
    - `playLabel` (default "Play {title}")
    - `captions` (a WebVTT file) with `captionsLang`
  - **Play button.** It is drawn in CSS on the brand colour, so it needs no icon set.
  - **Angular.** It is `div[uioVideoEmbed]`. It writes an iframe's `src` only for an http(s) or relative URL, rather than adding a peer dependency on the platform sanitizer.

### Patch Changes

- 3336b5f: Tested against the Ark UI a fresh install gets, and requires it: `@ark-ui/react` and `@ark-ui/vue` ^5.40.1, `@ark-ui/svelte` ^5.25.2 (zag 1.49). The gates had been running 5.37, 5.39 and 5.24, older than what users install, and the newer machines change several things a page shows. Every library now renders what zag 1.49 renders:
  - **Toast:** in a right-to-left app the toasts sit bottom-left again in React, Svelte and Vue. Ark 5.40 began passing the Toaster's `dir` to its machine, which put them bottom-right.
  - **Tour:** closing a React tour with its close button, Escape or a Done action reports `onStepChange(null)` again. A tour rendered with a `stepId` that names a step now opens at it in every library (it used to stay closed until the id changed). A `wait` step with no target keeps the card, backdrop and spotlight hidden until the tour moves on. A `skip` action is the machine's own (`data-type="skip"`). The card is a `role="dialog"`, its close button is `type="button"`, and the backdrop, spotlight and positioner carry `data-instant` while the spotlight should jump rather than glide. In Vue the backdrop is rendered, hidden, when there is no step or the step asks for none, as in the other three.
  - **Editable** and **PinInput** no longer point `aria-labelledby` at a label that isn't rendered. PinInput's cells sit in a `role="group"` named by the label.
  - **Popover:** the title is an `<h2>` in every library. Angular examples use `<h2 uioPopoverTitle>`.
  - **AngleSlider** markers and value, and **Listbox** and **CommandMenu** item text, are `<span>`s in every library. The stylesheet lays them out the same either way.
  - **FileUpload:** the label carries `data-invalid` when the field is invalid.
  - **QRCode:** the downloaded PNG includes the overlay's logo, drawn over the code where it sits on screen. The other three got this from zag 1.49; Angular's download now does the same.
  - **ImageCropper:** with `fixedCropArea` the crop box stays a tab stop, is not `aria-disabled`, and zooms with + and −.
  - **Select** in Svelte: the hidden native `<select>` is described by the helper or error text, as in React.
  - **Angular**, to match the other three:
    - Select's trigger is described by the helper or error text.
    - Combobox options carry `aria-selected="false"` until chosen. While the list is open, the number of results is announced, and on Apple platforms so is the highlighted option.
    - DatePicker's grid is named by the month on show, days inside a chosen range read "In range. …", and the month heading's "Switch to month view" is a description rather than its name.
    - RatingGroup's `aria-checked` and star label follow the value that is set (not the hover preview), so a half value reads "2.5 stars".
    - Steps items carry `data-complete`, `data-current` and `data-incomplete`, and the current step's trigger has `aria-current="step"`.
    - A Splitter's resize handle has the orientation of the bar, not of the split: `vertical` between side-by-side panels.
    - A closed FloatingPanel is `data-behind`, not `data-topmost`.
    - A disabled Collapsible's trigger is natively `disabled`, and a disabled ColorPicker's thumbs say `aria-disabled="true"`.
    - A modal Dialog, AlertDialog, Drawer or Sheet leaves readable whatever a control inside it has opened, such as a Select's list, and never hides a live region. When dialogs stack, only the topmost hides the page.

- 65969f9: **Carousel:** a carousel resized while it slides to a page (a phone rotated, a window resized just after Next) comes to rest on that page again, instead of stopped between two slides with neither whole in view. zag 1.49, which Ark 5.40 brings, stopped re-aligning the strip after a resize that lands mid-scroll; React, Svelte and Vue now do it themselves once the scroll ends, through `keepCarouselOnPage` from `@ui-organized/core`. Angular's carousel already re-aligned on every resize.
- 2d06d12: Collapsible: a trigger projected onto your own element keeps its label and its look.
  - **React: `CollapsibleTrigger` and `CollapsibleContent` keep their children with `render`.** Both discarded them, so `<CollapsibleTrigger render={<Button />}>Show more</CollapsibleTrigger>` drew an empty button. They now project the children into the element, as the Popover, Menu and Dialog triggers do.
  - **A projected trigger keeps its own look** in React (`render`), Svelte (`asChild`) and Vue (`as-child`). The trigger stamped its own classes on the element: `collapsible__trigger` stripped a Button's background, border and padding, and `text-emphasis-body-large` outranked the Button's text size. The element now gets the trigger's behaviour and ARIA and the class you pass, not the trigger's classes. A projected panel still gets `collapsible__panel`, because its open and close animation depends on it.
  - **A trigger styled with other classes keeps them.** The trigger's own rules now have no specificity, so `className="btn btn--ghost"` (or `class="btn …"` on Angular's `uioCollapsibleTrigger`) wins wherever the stylesheets load. Before, it depended on load order.

- 7538cc7: File sizes under a kilobyte read "70 B", not "70 byte".

  The short unit name `Intl` gives for bytes is "byte" in English, whatever the number, so Attachment and FileUpload showed a 70-byte file as "70 byte" beside "1.54 kB" for a larger one. `formatFileSize` now writes the number and `B` below 1,000 bytes, and React's, Svelte's and Vue's FileUpload rows use it instead of Ark's own size text, which said the same. Angular already used `formatFileSize`.

- 3d49df0: `ref` reaches the element on every component whose props accept one. Sixteen components typed `ref` but were plain function components, so under React 18 React dropped it with a warning and the ref stayed null: a composer could not focus its TextArea, a `/` shortcut could not focus a SearchInput, and nothing could measure a Button.
  - **Fields:** `Input`, `TextArea`, `SearchInput`, `PasswordInput`, `DateInput` and `DateTimeInput` pass `ref` to their native `<input>` or `<textarea>`. SearchInput's clear button and the date fields' calendar still write through their own refs beside yours.
  - **Button** passes it to the element it renders: its `<button>`, the `<a>` it renders for `href`, or your `render` element, whose own ref is kept too.
  - **Navigation:** `Breadcrumb` and `Pagination` pass it to their `<nav>`, and `NavItem` and `NavSubItem` to their `<button>`.
  - **FloatingPanel:** `FloatingPanelTrigger`, `FloatingPanelHeader`, `FloatingPanelTitle`, `FloatingPanelBody` and `FloatingPanelClose` pass it to their element.

  Each of these, and `ChipSegment`, now has a `displayName`, so it is named in React DevTools in a minified build.

- 8952a22: An app no longer carries Ark's toast store unless it shows a toast. The shared toaster was created by a call at the top of its module, which a bundler can't drop, so every app that imported anything from the package bundled the store: about 2.5 KB gzip, with the package's contexts, in an app that renders only a `Kbd`. That call and every other one at the top of a module are now annotated `/* @__PURE__ */`, so an app carries the components it imports and what they use.
- 075b3d8: Skeleton follows the surface it sits on. The fill and the shimmer are now the theme's content colour at low alpha instead of fixed ramp steps, so a skeleton is a faint tint of its background and the sweep stays visible on every surface, in both modes. The shimmer is slower (2s) and rests between passes instead of sweeping continuously.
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

- a3e4212: Tag's remove button is named "Remove" when you give it no `removeLabel`.

  The button has an icon and no text, so without a `removeLabel` it had no accessible name: axe flagged it and a screen reader announced only "button". Naming what it removes, such as "Remove Design", is still better, so that a row of tags is not a row of identical Remove buttons.

- c45c0f6: Tour: action buttons do what their docs say, and are named by what they say.
  - **An action with no `action` is a Next**, as `TourStepAction` documents. React, Svelte and Vue passed it to zag as given, and zag treats a missing action as a custom one with no function, so `{ label: "Start" }` drew a button that did nothing. It now moves the tour on, and is primary like any Next. Angular already did this.
  - **Action buttons are named by their visible label.** zag labels next, previous and dismiss buttons "next step", "previous step" and "close tour", and that label won over the button's text, so a Start or Done button was announced as something it does not say and voice control could not find it by its label (WCAG 2.5.3). All four libraries now use the button's own label.
  - **Svelte and Vue: a step with no `target` and no `type` opens**, as a centred step, as documented. The machine rejected it ("has no target or type") and the tour never opened. React already inferred the type.
  - **Svelte and Vue: closing a tour reports `null`** through `onStepChange` (`stepChange` in Vue), as documented. The zag version these two bundle stopped clearing the step on dismiss, so the callback never heard it and the caller's state kept the last step.
  - **Svelte: `stepId` is followed only when it changes.** The sync also re-ran on the tour's own updates, so a Next was undone if the prop had not caught up. React had the same race.

- 55aba20: Tour dims the whole window and points at its target on long pages.
  - **All four libraries:** a step whose target was further down the page scrolled to it and left the window undimmed. The backdrop covered only the first screen of the page. It now covers the whole document, and the card paints above it.
  - **Angular:** every step's card was centred on the window and the spotlight never moved. A tooltip step now scrolls its target into view, spotlights it, cuts it out of the backdrop so it can still be clicked, and places the card beside it on the step's side, with the arrow pointing at it. The card flips to the other side when there is no room, and the spotlight and card follow the target as the page scrolls or resizes. Clicking the target no longer ends the tour.

  `@ui-organized/core` adds the geometry the libraries share: `tourClipPath`, `growTourRect`, `observeDocumentHeight`, `TOUR_SPOTLIGHT_OFFSET` and `TOUR_GUTTER`.

- 62a52d0: Tour: closing a tour keeps it closed. Its close button, a `dismiss` action and Escape all closed it for an instant and then started it again on the same step, so a React tour could never be ended. The sync from `stepId` now acts only when the prop changes, not on the tour's own updates. A `skip` action also works now: it was passed to zag as a string its buttons do not handle, so it did nothing.
- 5316c79: Tour leaves room for the spotlight when a step scrolls to its target. The scroll used to stop at the target's edge, so the outer 10px of the spotlight fell outside the window. Now the whole spotlight stays in view, whichever way the page scrolls.

  `@ui-organized/core` adds `scrollTourTargetIntoView`, which the four libraries share.

- 54ca8be: VideoEmbed plays embed URLs cleanly.
  - **Angular:** pressing play on an embed URL (a player page, not a video file) no longer throws NG0910 and shows no player. Angular refuses to bind an iframe's `allow`, so the template now writes it out.
  - **All four:** the iframe no longer sets `allowfullscreen` beside `allow`. `fullscreen` in `allow` already grants it, and Chrome logged a warning about the pair on every play.

- Updated dependencies [eac425a]
- Updated dependencies [92e258a]
- Updated dependencies [cd991ea]
- Updated dependencies [00c722e]
- Updated dependencies [07e769a]
- Updated dependencies [dd85153]
- Updated dependencies [91e5fce]
- Updated dependencies [65969f9]
- Updated dependencies [8d35c6a]
- Updated dependencies [c983572]
- Updated dependencies [952ca8b]
- Updated dependencies [2d5567e]
- Updated dependencies [6571dc8]
- Updated dependencies [3c85868]
- Updated dependencies [e08d7c0]
- Updated dependencies [55d26ed]
- Updated dependencies [2d06d12]
- Updated dependencies [721d19e]
- Updated dependencies [b50eb13]
- Updated dependencies [bca0cda]
- Updated dependencies [5d101f4]
- Updated dependencies [8d3f6cb]
- Updated dependencies [fe36c60]
- Updated dependencies [7538cc7]
- Updated dependencies [b50eb13]
- Updated dependencies [2b047ba]
- Updated dependencies [a4cfa9d]
- Updated dependencies [1c30557]
- Updated dependencies [7766c5f]
- Updated dependencies [77cc282]
- Updated dependencies [e8e642b]
- Updated dependencies [8f00213]
- Updated dependencies [62a52d0]
- Updated dependencies [dcfc002]
- Updated dependencies [480a80a]
- Updated dependencies [2301365]
- Updated dependencies [9c526b5]
- Updated dependencies [42a6fbb]
- Updated dependencies [d8cdd55]
- Updated dependencies [de72082]
- Updated dependencies [67a26fb]
- Updated dependencies [7eba10e]
- Updated dependencies [075b3d8]
- Updated dependencies [112678d]
- Updated dependencies [b7a3c26]
- Updated dependencies [f6b3af2]
- Updated dependencies [7eba10e]
- Updated dependencies [952eab2]
- Updated dependencies [59254b0]
- Updated dependencies [b5607b0]
- Updated dependencies [69ded75]
- Updated dependencies [61d98cd]
- Updated dependencies [f4c4b2d]
- Updated dependencies [55aba20]
- Updated dependencies [55aba20]
- Updated dependencies [5316c79]
- Updated dependencies [7bb55ed]
  - @ui-organized/utils@4.1.0
  - @ui-organized/tokens@3.6.0
  - @ui-organized/core@6.3.0

## 6.2.0

### Patch Changes

- c7fe12f: A Combobox whose value is set before its options load now shows the selected option's label once the options arrive. Before, the input stayed empty with the placeholder showing until someone opened the combobox, even though the value was selected. This affected any list fetched after the form was filled in, such as a saved setting meeting a list loaded from an API.

  The label is filled in only while the combobox is closed and its input is empty. Text someone is typing is never replaced, including when the options are refetched or rebuilt as they type.

- Updated dependencies [d77dcaa]
- Updated dependencies [abddf1f]
- Updated dependencies [bc745a0]
- Updated dependencies [2a052c9]
  - @ui-organized/tokens@3.5.1
  - @ui-organized/utils@4.0.1
  - @ui-organized/core@6.2.0

## 6.1.0

### Patch Changes

- @ui-organized/core@6.1.0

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

- 83201b5: Tag: remove the `warning` variant. It duplicated `caution` in purpose and was the only Tag colour with no counterpart in the Figma library. Use `caution` instead. Alert, Meter and Progress keep their `warning` variants.
- 2a6ea22: **Ten packages move to one version line at 6.0.0.**

  Nine of them have never been published. The tenth, `@ui-organized/react`, was at 5.1.0 and is the reason the shared line starts at 6: a group cannot go backwards, so it takes the highest version in it and moves up together.

  **This is a renumbering, not a breakage — and it is worth being exact about that.** `@ui-organized/react`'s public API is unchanged: nothing was removed from its barrel (96 export lines became 140), its `exports` map is byte-identical, and its peer dependencies are untouched. The only change to its manifest is internal — it now depends on `@ui-organized/core` instead of `class-variance-authority`. If you are upgrading from 5.1.0 and only use `@ui-organized/react`, there is no migration: install, and the same imports resolve to the same things.

  The reason for the major is that **the design system stopped being one library.** Ten packages that ship together and depend on each other by exact version are much easier to reason about on one line than on ten, and the alternative — `react` at 5.2.0 beside `core` at 0.2.0 and `react-table` at 1.0.0 — makes "which versions go together" a question every consumer has to answer from a changelog.

  **What is actually new.** `@ui-organized/core` holds the CSS, the style recipes and the token contract, and the four framework libraries render against it: `@ui-organized/react`, `@ui-organized/svelte`, `@ui-organized/vue` and `@ui-organized/angular`, each with the same 68 components. The data table ships as an engine (`@ui-organized/table-core`) plus one adapter per framework. Every one of those is checked against React's DOM by a parity harness rather than asserted — the four libraries render the same markup, carry the same ARIA and answer the same keys, and the gates that prove it run on every commit.

  `@ui-organized/core` is a **dependency** of each framework library, not a peer, so nobody has a new install step and no import path changed. `@ui-organized/tokens` and `@ui-organized/utils` keep their own version lines: they are consumed by things outside this group.

### Minor Changes

- e6613d2: **Semantic colour roles now hold WCAG AA for every brand × neutral × mode.** Colour values move in this release **because the old ones failed AA**. If you colour-matched against the previous output, expect differences in the places listed below.

  A new regression test resolves all 572 combinations (26 brands × 11 neutrals × 2 modes) and checks each text, link, button-label and focus pair against its WCAG floor. `pnpm audit:contrast` prints the same audit.

  **`@ui-organized/utils`**
  - `getCoreFamily(name)` now returns the **derived** ramp for neutral families, re-lightened to match grey step for step. The authored tinted neutrals differ from grey by up to 23 L\* mid-ramp, and 19 of 33 dark-mode text pairs failed on them. The authored ramps are still available through the new `getAuthoredFamily(name)`, for palette display.
  - `resolveSemanticColors` / `resolveSemanticRefs` choose three roles by contrast instead of using a fixed step:
    - `--color-interactive-contents` (the filled-button label) is near-black on light brand fills. 13 of 26 brands, including candlelight at 1.99:1, used to get a white label.
    - Primary fill states walk the ramp away from the label when they would fail with it.
    - Link states (`--color-interactive-tertiary-{default,hover,active}`) walk the ramp until they clear 4.5:1 on both surfaces, and stay on distinct steps.
  - An unresolvable ref now **throws** instead of being written into CSS as `"grey.2400"`. `getNeutralPreset()` ramps are 16-step pack presets and are not valid input to the resolver.
  - New exports: `getAuthoredFamily`, `contrastRatio`, `relativeLuminance`, and `pickPrimaryLabel` (the label the resolver puts on a given primary fill, for shade pickers). Both theme builders now judge primary shades by that label, so light brands keep their own 1400 with a dark label instead of being forced to a dark shade.

  **`@ui-organized/tokens`**
  - Default theme: `--color-interactive-primary-active` → `brand.1500` in both modes (the label on the pressed fill was 4.15:1). Light `--color-interactive-tertiary-active` → `brand.1700`. Dark `--color-interactive-tertiary-hover` → `brand.1200` (it was 2.35:1, darker than the page) and dark `-active` → `brand.1000`.
  - `initTheme()` no longer writes to storage on load, and it follows the OS until an explicit `setTheme` or `toggleTheme`. `setTheme("system")` returns to following the OS. A browser reporting `no-preference` now resolves to **light** (it used to resolve to dark). The fallback can be set with `initTheme({ fallback })` or positionally as before.
  - Overlay tokens (`--color-interactive-ui-*`, `-secondary-*`, `-ghost-*`) document their alpha at the point of definition and in the README.

  **Components**
  - Focus rings are drawn with `outline`, not `box-shadow`, in every component. A consumer `box-shadow` no longer erases the focus indicator, and the ring now shows in forced-colors mode.
  - Button hover and press rules are wrapped in `:where()`, so one consumer class restyles every state.
  - New icons for theme toggles: `sun`, `moon` and `monitor`.

- 4bfb23a: **ColorPicker: the popup's notation row, redrawn to the design — and given to all four libraries.**

  The format select now takes a **full-width row of its own**, with the channel fields on the row beneath it, and both are the library's own **`Select` and `Input`** rather than a bare `<select>` and `<input>` dressed to resemble them. Two controls that live inside a popup are still controls: they now pick up the field chrome — surface, hairline, radius, focus ring, disabled treatment, and the `sm` height and padding — from the same rules every other form control reads, and keep them when that chrome moves.

  The cost is that the picker opens a second surface above the one it is already showing. The dismissable-layer stack under all four libraries is built for exactly that — a select opened inside a dialog closes itself and leaves the dialog alone — so the picker stays open while the notation list is up. That is pinned by interaction tests on all three engines.

  **The row itself is new in Svelte, Vue and Angular.** It existed only in React before, which meant three of the four pickers could be driven by eye and not by number. All four now offer HEX / RGB / HSL / OKLCH, with the same channels in the same order, from one shared table:

  ```ts
  import { COLOR_NOTATIONS, COLOR_NOTATION_FIELDS } from "@ui-organized/core";
  ```

  `@ui-organized/core` also now exports the OKLCH ⇄ sRGB maths (`rgbaToOklch`, `oklchToRgba`, `formatOklch`, `parseOklch`), which moved out of the React package so four libraries share one copy of arithmetic rather than four that can drift. Nothing was removed from `@ui-organized/react`'s public API — the helpers were internal there.

  **`showFormatInputs`** — already on the React picker — is now on the Svelte, Vue and Angular ones too. It defaults to `true`; turn it off for a picker meant to be driven by eye.

  Also in this change:
  - The popup is the design's **240px** and sizes as `border-box`, so the number describes the popup rather than its content box.
  - The popup carries an accessible name in every library. Ark gives it `role="dialog"`, and a dialog with no name reaches a screen reader unnamed (axe `aria-dialog-name`) — React already named it; Svelte, Vue and Angular now do too.
  - **`UioInput`** (Angular) accepts `value`, `aria-label`, `inputMode`, `spellcheck`, `min`, `max` and `step`. Angular has no prop spread, so native attributes have to be declared, and these are the ones a control inside a popup needs. `readOnly` now flags the control rather than the field — the root reports no `data-readonly`, matching React, for the reason the component already gives for `data-disabled`.

- 978fa2f: New package: `@ui-organized/core`, the framework-neutral foundation the Svelte, Vue and Angular libraries will share with React.

  Most of this design system was never React. The component stylesheets are plain global CSS with BEM class names and `var(--token)` values, and every state style keys off the `data-*` attributes the headless layer emits — `[data-state]`, `[data-highlighted]`, `[data-disabled]`, `[data-invalid]` — which Zag emits identically in every framework it supports. The variant recipes are `cva` maps: pure functions from props to a class string. Between them that is roughly three quarters of the source, and none of it could be reached without depending on `@ui-organized/react`.

  So it moved: 66 stylesheets, 54 variant recipes, the control-size tables, Calendar's date arithmetic, Pagination's page-window algorithm, `OMIT_ARIA`/`popupControls`, and the tooling that derives the token contract from the CSS.

  **Nothing about the React package's public API changed.** The same 352 exports, the same props, the same rendered markup, and `@ui-organized/react/styles` still resolves to a stylesheet whose rules are byte-identical to the one 5.0.1 shipped. `@ui-organized/react/token-contract.json` still exists and still lists the same 136 tokens, because `@ui-organized/cli` reads that file out of an installed package at runtime.

  Two visible differences, neither of which should reach a consumer:
  - `class-variance-authority` is no longer a dependency of `@ui-organized/react` — the recipes that called it live in core now — and the ESM bundle is ~15% smaller as a result.
  - The `/* … */` source-path comments esbuild writes into `dist/index.css` now name the core package. The CSS rules either side of them are unchanged.

  Consumers who want the stylesheet without the React package can now take `@ui-organized/core/styles.css`, or one component at a time via `@ui-organized/core/components/Button/Button.css`.

- 93991ae: Fix: `Pagination`'s list items carried no spacing of their own, so any page that styles `li` pushed the page buttons off the line they shared with everything beside them.

  The row is a cluster of controls that happens to be marked up as a list — `.pagination__list` already zeroed the list's own margin and padding, but not the items'. A docs site, a CMS article, or any reset with list rhythm in it then added a bottom margin per `li` and one under the list, and the nav grew half a row taller than its buttons. In our own docs that read as a pagination row floating above the row count and the page-size select next to it, even though all three boxes were centred on the same line.

  `.pagination__list > li { margin: 0; padding: 0 }`. Nothing changes for a page that was not styling list items.

- **21 components new to `@ui-organized/react` since 5.1.0**, completing its coverage of Ark UI. Each one also ships in the Svelte, Vue and Angular libraries, with the same markup, ARIA and keyboard behaviour.
  - **Inputs:** `AngleSlider`, `ColorPicker`, `Editable`, `FileUpload`, `PinInput`, `RatingGroup`, `SignaturePad`, `TagsInput`
  - **Collections and structure:** `Carousel`, `Listbox`, `Marquee`, `Splitter`, `Steps`, `TreeView`
  - **Overlays:** `FloatingPanel`, `Tour`
  - **Display and utility:** `Clipboard`, `ImageCropper`, `QRCode`, `Timer`

  `Progress` gains `shape="circular"`, a ring with the same value, variants and states as the bar, sized to sit beside an avatar or inside a tile.

  **`DatePicker` ships deprecated.** Use `DateInput` for a single date or `DateRangeInput` for a range. `DatePicker` is no longer documented and will be removed in the next major release.

- 6eb40a7: Export `ToastOptions`.

  It is the argument to `toast.add()` — the whole imperative toast API — and was
  the one part of it a consumer could not name:

  ```ts
  import { useToastManager, type ToastOptions } from "@ui-organized/react";

  const SAVED: ToastOptions = { title: "Saved", type: "success" };
  ```

  Found by the cross-framework parity harness, which could not type a shared
  fixture: the Svelte and Vue packages have exported it since they were written.
  Additive only — no behaviour changes.

- 63cc837: **New: `Chip`**, a compact token standing for something the user _added_ (a filter, a facet, a recipient), in all four libraries.

  ```tsx
  <Chip label="Role" operator="is any of" value="Owner, Admin" />
  <Chip label="Team" value="Design" onRemove={drop} removeLabel="Remove team: Design" />
  ```

  It is not a variant of `Tag`, and the difference is worth stating: a `Tag` reports status the user did not choose and is a non-focusable `<span>`; a `Chip` stands for something the user can edit or remove.

  **A chip reads as a short sentence, in segments.** `label` names the thing, `operator` is the relation ("is any of", "is before", "is greater than") and `value` is the value. Only the value truncates: losing the end of "Admin, Owner" still reads, losing the end of "Role" does not. Every relation is spelled out in words, so the chip reads the same whether it is seen or heard.

  **Each segment can be its own control.** The shorthand props render static segments. For a chip whose parts each open something, compose `ChipSegment`s as children and project each one into its own menu or popover trigger:

  ```tsx
  <Chip selected onRemove={remove} removeLabel="Remove filter: Name">
    <ChipSegment part="label" onClick={openFields}>
      Name
    </ChipSegment>
    <ChipSegment part="operator" onClick={openOperators}>
      is greater than
    </ChipSegment>
    <ChipSegment onClick={openValue}>10</ChipSegment>
  </Chip>
  ```

  That is the structural decision the component exists to hold. The segments and the dismiss button are **siblings** inside a `<span role="group">`, never nested, because a button within a button is invalid HTML and an axe `nested-interactive` violation; the wrapper is what makes several controls look like one object. A chip that opens nothing renders `<span>` segments rather than buttons, so a list of static tokens does not become a list of empty tab stops.

  Also:
  - **`selected`** (one of its menus is open, or it is toggled on) and **`incomplete`** (it does not yet stand for anything; dashed, because it is an invitation and not an error).
  - **`disabled`** disables every segment, including ones you composed, and the dismiss button.
  - `removeLabel` is the dismiss button's whole accessible name, and the component warns in development when `onRemove` is set without one: a row of chips whose buttons all say "Remove" gives assistive tech six identical controls.
  - Angular spells it `<span uioChip>` with `button[uioChipSegment]` / `span[uioChipSegment]` parts, and a `removable` input with a `(remove)` output in place of `onRemove`.
  - `@ui-organized/core` exports the recipes, `chipStyles` and `chipSegmentStyles`, and the `ChipSegmentPart` type.

  No new tokens: the chip is drawn from the interactive, content and border colours and the spacing scale that every theme already supplies.

### Patch Changes

- **Clicking a control no longer draws the keyboard focus ring.**

  Browsers match `:focus-visible` on every focus of a text field, mouse included, so CSS alone cannot tell a click from a Tab. The text fields now tell them apart. After a click, the field's border takes the focus colour; after Tab, the full ring is drawn as before. This covers `Input`, `TextArea`, `PasswordInput`, `SearchInput`, `NumberField`, `PinInput`, `TagsInput`, `Editable`, `Combobox`, `DateInput`, `DateTimeInput` and `DateRangeInput`. An invalid field keeps its error colour either way.

  The tracking is a new entry point, `@ui-organized/core/focus-modality`. It records `data-focus-modality="pointer" | "keyboard"` on `<html>`, and the fields start it on mount, so you need do nothing. Typing into a field you clicked still counts as pointer use: only Tab, or keys pressed outside a text field, switch to keyboard. A page that never mounts a text field never installs it and keeps the full ring everywhere. To read the same state for your own controls, call `trackFocusModality()`. `FOCUS_MODALITY_ATTRIBUTE` and the `FocusModality` type are exported beside it.

  `Checkbox`, `Radio`, `Switch` and `SegmentedControl` stop showing a ring after a click too. Zag marks their hidden input as focus-visible when a `<label>` forwards a click to it, so the ring now also requires the browser's own `:focus-visible`, which is false for pointer focus.

  Also:
  - **Closed overlays are removed from layout and from the accessibility tree.** Ark keeps a closed part mounted and hides it with `hidden`, and a component's own `display` rule was overriding that. Closed `Dialog`, `AlertDialog`, `Sheet`, `Select`, `Combobox`, `ColorPicker`, `DatePicker`, `Tour` and `FloatingPanel` content stayed reachable by keyboard and screen reader, a collapsed `TreeView` branch still exposed its children, every `Listbox` option showed a checkmark, and a hidden `Button` stayed clickable. `[hidden]` is now restored once, for every component, in the base stylesheet.
  - `Dialog`'s backdrop fades in rather than appearing at full strength on its first frame.
  - The destructive `Button` always takes a light label. `--color-interactive-contents` is derived from the brand fill and turns dark on a light brand, but the crimson destructive fill never changes with the brand.
  - An indeterminate `Checkbox` shows its dash. It was rendering an empty box.
  - `Switch` contains its hidden input, as `Checkbox` and `Radio` do. Focusing a switch inside a scrolled panel no longer scrolls that panel.
  - `SegmentedControl`'s track is a wash (`--color-surface-overlay-primary`) instead of a fill, so it reads as a well on any surface.
  - `Listbox` (React, Svelte and Vue): pressing an option inside a scrolled container no longer scrolls the list's top into view between press and release, which made the tap select the wrong option, or nothing.

- Updated dependencies [e6613d2]
- Updated dependencies [4bfb23a]
- Updated dependencies
- Updated dependencies [83201b5]
- Updated dependencies [978fa2f]
- Updated dependencies [93991ae]
- Updated dependencies
- Updated dependencies [83201b5]
- Updated dependencies [2a6ea22]
- Updated dependencies [63cc837]
  - @ui-organized/utils@4.0.0
  - @ui-organized/tokens@3.5.0
  - @ui-organized/core@6.0.0

## 5.1.0

### Minor Changes

- eea54c1: Fix: every popper-positioned overlay computed `z-index: auto`. The whole `--z-index-*` scale was dead code for seven components, and a dropdown opened inside a `<Dialog>` rendered behind it.

  `@zag-js/popper` owns the positioner's stacking. It writes an inline `z-index: var(--z-index)` onto the positioner, then fills that variable by reading the popup:

  ```js
  // @zag-js/popper — get-placement.mjs
  floating.style.setProperty("--z-index", getComputedStyle(contentEl).zIndex);
  ```

  So the contract is _style the popup, the positioner inherits_. This package styled the positioner:

  ```css
  .select-positioner {
    z-index: var(--z-index-popover, 1000);
  } /* never applied */
  ```

  zag read `.select-popup`, which declared no `z-index`, hoisted `auto`, and its own inline style outranked the stylesheet rule. Nothing threw and the rule was right there in devtools — the only symptom was an overlay losing to a dialog. zag latches the read after the first open, so it never self-corrects on a later render either.

  The declaration moved to the popup in all eight affected components: `Select`, `Combobox`, `Menu`, `ContextMenu`, `Popover`, `HoverCard`, `Tooltip` and the date pickers' popover. `Dialog`, `Sheet` and `Toast` were never popper-positioned and were already correct — which is exactly why a dropdown-in-a-dialog was the case that surfaced this.

  **The stacking scale is reordered: anchored surfaces now outrank modal ones.**

  | Token               | Was    | Now    |
  | ------------------- | ------ | ------ |
  | `--z-index-dialog`  | `1100` | `1100` |
  | `--z-index-popover` | `1000` | `1200` |
  | `--z-index-tooltip` | `1200` | `1300` |
  | `--z-index-toast`   | `1300` | `1400` |

  Ranking popovers _below_ dialogs never described a real arrangement. An anchored surface is always spawned from something, and that something is often a dialog, so it has to paint over its own host. The previous order only looked correct because the values were inert.

  **If you layer your own overlays against these tokens, re-check them** — a fixed header at `1150` that used to clear every menu no longer does. Reference the tokens rather than the literals; both packages export the scale (`zIndexTokens`, `globalConstantVars()`).

  **If you patched this in app CSS**, the `!important` block on `[data-scope]` positioners was the only lever available — no component exposes a `zIndex` prop, and these elements portal to `document.body`, so there is no ancestor to scope to. It can be deleted. Leaving it in place is harmless; it just wins redundantly.

  **New regression gate:** `overlayStacking.test.ts` derives the popper-backed positioners from the rendered TSX and fails if any of them declares `z-index`, if any popup omits it, or if the tier order stops putting anchored surfaces above modal ones. A new anchored component has to be declared in it rather than silently inheriting the bug. The token-contract deriver now strips CSS comments too — prose that quotes `var(--z-index)` was otherwise entering the contract as a token every theme had to ship.

### Patch Changes

- Updated dependencies [eea54c1]
  - @ui-organized/tokens@3.4.0

## 5.0.1

### Patch Changes

- a013962: Fix: icon registration was tree-shaken out of every production build.

  `5.0.0` moved each icon library behind a subpath that registers itself by side effect:

  ```ts
  import "@ui-organized/react/icons/lucide"; // registerIconSet(lucideIcons)
  ```

  …while `package.json` declared `sideEffects: ["**/*.css"]`, which tells every bundler the JS in this package is pure. A side-effect-only import of a module the bundler believes is pure is exactly what tree shaking deletes, so the registration never ran and `<Icon>` rendered nothing — **in production builds only**. `vite dev` doesn't tree-shake, so development looked correct, and the build was green with no warning.

  Measured on a real app: 0 `<svg>` after `vite build`, 8 of 8 after the fix.

  `sideEffects` now exempts the icon modules, and stays narrow everywhere else so unused components still drop out:

  ```jsonc
  "sideEffects": ["**/*.css", "./dist/icons/*.mjs", "./dist/icons/*.js"]
  ```

  **The `<Icon>` warning now fires in production too.** It was dev-only, on the reasoning that a production problem should surface in development first. That reasoning failed in the one case that mattered: the bug existed _only_ in production, so the sole diagnostic was suppressed exactly where it was needed. Production now gets one short actionable line; the detailed guidance stays in development, and now mentions tree-shaking as a cause when icons work in dev but not in a build.

  **New release gate:** `examples/icon-smoke` is a minimal app using the documented setup and nothing else. The gate builds it for production, executes the built bundle under jsdom, and counts the `<svg>` elements it actually renders. Nothing cheaper works — unit tests import the module by name, which defeats tree shaking; `vite dev` never reproduces it; and grepping the bundle proves nothing because production output is minified. It builds its own dependency closure and needs no browser binaries, so it runs anywhere. In CI and in `pnpm release`.

## 5.0.0

### Major Changes

- 92af28d: **Breaking:** icon libraries now load through per-library subpaths. Add one import.

  ```diff
  + import "@ui-organized/react/icons/lucide";   // or /tabler, or /heroicons

    <IconProvider library="lucide" style="outline">
  ```

  That is the whole migration. Everything else about `IconProvider` and `<Icon>` is unchanged, and forgetting it is loud rather than silent — `<Icon>` renders nothing and logs the exact line to add.

  **Why it had to break.** All three icon libraries were declared optional peers, but `dist/index.mjs` imported all three with static top-level `import` statements. `optional` only suppresses npm's install-time warning; at bundle time every one of them was a hard requirement. An app that used only Lucide, with only Lucide installed, failed its production build with 168 errors:

  ```
  [MISSING_EXPORT] "IconArrowDown" is not exported by
  "__vite-optional-peer-dep:@tabler/icons-react:@ui-organized/react"
  ```

  …for a library it never referenced. The alternative fixes were worse: declaring all three as hard peers means 96 MB of icon packages in every install, and lazy `import()` would make the most common element in the system render a frame late.

  Now the main entry imports no icon library at all. Each library lives behind its own subpath, which is the only module that touches it, so the ones you don't import are never resolved — not at install, not at build. `<Icon>` stays synchronous.

  Also in this release:
  - `IconProvider` accepts an `icons` prop, if you'd rather pass the set explicitly than rely on an import side effect: `import { lucideIcons } from "@ui-organized/react/icons/lucide"`.
  - **`render`-prop triggers no longer discard `children`.** `<PopoverTrigger render={<Button icon="plus" />}>Add item</PopoverTrigger>` silently dropped "Add item", giving an icon-only button with no label and no warning. Children are now projected into the rendered element; when that element already has its own children the combination is ambiguous, so the library keeps its children and warns in development. Fixed at all nine sites — Dialog, AlertDialog, Popover, Menu, HoverCard and Sheet triggers and closes.
  - `IconProvider`'s context value is memoised, so it no longer re-renders every `<Icon>` in the tree on each parent render.

## 4.2.0

### Minor Changes

- 7b759c8: Fix theming setup: a generated theme is now complete by construction, and the library degrades gracefully when one isn't.

  **`@ui-organized/react`**
  - `@ui-organized/react/styles.css` now resolves. It was never an exports subpath, so the spelling most people type — and the one the Theme Builder's own instructions shipped — failed the build on the first line. Both `/styles` and `/styles.css` are exported, and both carry TypeScript types, so consumers no longer need a `declare module` shim.
  - Component styles reference the non-themeable layout constants with fallbacks (`var(--z-index-popover, 1000)`, `var(--dimension-06, 240px)`). A theme that omits them used to fail silently — green build, clean console, sidebar shrunk to fit its content and every portalled overlay stacking on DOM order alone.
  - Ships `token-contract.json`, importable as `@ui-organized/react/token-contract.json`: the generated list of all 122 custom properties the components consume but don't define. Derived from the component CSS, so it can't drift from the library — use it to check a theme is complete.

  **`@ui-organized/tokens`**
  - New typed exports `dimensionTokens`, `zIndexTokens` and `globalConstantVars()`. The z-index scale used to be a string literal appended to `variables.css` after the build, which made it unimportable — and that is precisely why theme generators dropped it. It is now a DTCG source file like every other token.

  **`@ui-organized/export`**
  - `exportCss` backfills the layout constants for any document that doesn't define them. A document that does keeps its own values.

### Patch Changes

- 7b759c8: ScrollArea: a Root bounded by `max-height` rather than a fixed `height` now scrolls instead of clipping. The viewport inherits the Root's cap, so `<ScrollArea style={{ maxHeight: 320 }}>` behaves like the fixed-height form once the content outgrows it, and is unchanged when neither is set.
- Updated dependencies [7b759c8]
  - @ui-organized/tokens@3.3.0

## 4.1.0

### Minor Changes

- b616cc8: Remove build-time and unused packages from the published runtime dependency tree.

  `style-dictionary` is a build-time-only tool and is now a devDependency of `@ui-organized/tokens`; it was previously installed by every consumer of `@ui-organized/react`. Also drops the unused `@ui-organized/schema` dependency from `@ui-organized/utils` and `@ui-organized/react`.

  No API changes. Consumer install drops from ~253 packages to ~96.

### Patch Changes

- Updated dependencies [b616cc8]
  - @ui-organized/tokens@3.2.0
  - @ui-organized/utils@3.2.0

## 4.0.0

### Major Changes

- af36060: Rename `Badge` to `Tag` and restyle. The component, its props (`BadgeProps` → `TagProps`, `BadgeVariants` → `TagVariants`), and CSS classes (`.badge*` → `.tag*`) are renamed; the `variant`, `size`, and `emphasized` API is unchanged. Styling is more compact and modern — soft ~4px rounded corners (was a full pill), tighter padding, a smaller default font size, and lighter (medium) weight — inspired by Carbon tags and Atlassian lozenges.

  Adds an optional `icon` prop (canonical icon name or icon component) with `iconPosition` (`"left"` | `"right"`, default `"left"`). The icon renders at 16px across every tag size, sits `spacing-01` from the label, inherits the tag's color, and never shrinks (the label truncates instead).

  Migration: replace `import { Badge } from "@ui-organized/react"` with `Tag`, and `<Badge …>` with `<Tag …>`.

### Minor Changes

- 67687e1: Add `SegmentedControl` — a single-select control that lays mutually exclusive options in a shared track with a sliding pill marking the selection, per the Figma design. Built on Ark UI's `SegmentGroup` (keyboard nav + form participation via hidden radio inputs). Props: `items` (value/label, optional `icon`, per-item `disabled`), `value`/`defaultValue`/`onValueChange`, `size` (`sm`/`md`/`lg`), `disabled`, and `name`. Segments share equal width (sized to the widest label) and the whole component is theme-aware.
- 980ecf0: Styling updates

### Patch Changes

- 67687e1: Align `Alert` with the Figma design: removed the 1px status-colored border so the alert is now a borderless filled block, tightened the vertical padding to `space-03`/`space-04` (was `space-04` on all sides), bumped the status icon to 20px (was 18px) and the dismiss icon to 20px (was 16px), and dropped the icon's 1px top nudge so it aligns flush with the title. Backgrounds and text continue to use the `status/*-bg` and `status/*-content` tokens.
- af36060: Align `Avatar` with the Figma design: add a 1px `border-primary` border, switch the fallback background from `interactive-ui-default` to the theme-aware `interactive-secondary-default` overlay, and set `box-sizing: border-box` so the fixed sizes stay exact with the border. The `xl` size now uses the heading font token to match its `heading-small` type style. Sizes (24/32/40/48/64) and shapes (circle/rounded/square) were already correct.
- a8e3b99: Card now matches the Figma card component. The `default` card gains the Figma surface: a 1px `border-primary` hairline on the primary surface, and the corner radius moves to `radius-06` (16px). Cards are now a flex column whose padding size (`sm`/`md`/`lg`) drives both the inset and the gap between sections at the Figma scale (8/12/16px), so `CardHeader`/`CardFooter` no longer add their own margins — they contribute only their divider rule.

  The `outlined` variant has been removed: the bordered look is now the `default`, so `variant` is `"default" | "elevated"`. Replace `variant="outlined"` with the default (drop the prop). `padding` is unchanged.

- 67687e1: ContextMenu now matches the Figma menu surface and the Menu component 1:1. Aligned the popup surface (`border-primary` + Figma `shadow-strong`), item type scale (`body-medium`, 20px leading icon), destructive items (destructive-ghost fill on hover/press with light text), group-label color (`content-primary`), and the separator (now the shared `<Divider>`). Checkbox items render the same check-glyph as the standalone Checkbox. ContextMenu and Menu are now one visual component that differ only in trigger behaviour (right-click/cursor-anchored vs. click/trigger-anchored).
- e3030d7: HoverCard now shares the Popover's Figma-aligned surface. The panel adopts `border-primary`, `space-03` (12px) padding, the Figma `shadow-strong`, and the 120ms enter/exit transition — replacing the older `border-data-entry` + two-layer shadow + 16px inset. The 320px preview max-width is unchanged.

  The pointer arrow has been removed: the `HoverCardArrow` export, the `HoverCardArrowProps` type, and the `showArrow` prop on `HoverCardContent` are gone. HoverCard and Popover are now one surface that differs only in trigger behaviour (hover/focus vs. click).

- 67687e1: Destructive menu items now use the destructive-ghost button's colors: colored text at rest (`interactive-destructive-default-ghost`) that fills solid with light text on hover/press (`interactive-destructive-hover`/`-active` + `content-light`), replacing the previous error-message text with a tinted-background highlight. The leading icon inherits the item color so it tracks through every state.
- af36060: Menu items now match the Figma spec: the label uses `body-medium` (14px) type and the leading icon is 20px (was `body-small`/12px). Also fixes `MenuCheckboxItem` so the check glyph actually renders when checked — the indicator was missing the `check` icon that the standalone `Checkbox` uses, so a checked item showed no mark.
- af36060: Update the `Meter` and `Progress` track background from `interactive-ui-default` to the theme-aware `interactive-secondary-default` overlay, following the design-token variable update (matches the `Avatar` fallback surface).
- 67687e1: Tag now matches the Figma tag component. Emphasized (solid) tags draw their label in `content-light` (Figma `content/light`, #fcfcfc) across every variant — previously success/info/info-secondary/error used `content-primary` (dark text) and caution used `content-inverse`, which rendered dark, theme-dependent labels on the solid status fills. Also dropped the non-Figma `letter-spacing` so the type tracking matches the design (0). Sizes, padding, radius, and subdued (tinted) styles were already correct and are unchanged.
- 67687e1: Align `Toast` with the Figma design: a 2px full border in the status color (was a 1px neutral border with a 3px left accent), `surface-primary` background, `shadow-medium` (`0 4px 8px rgba(0,0,0,0.25)`), and a 320px width. The status icon is now 20px, the description uses `body-medium`/`content-primary` (was `body-small`/`content-secondary`) to match the title's size, and the close button is a 28px ghost square with a 20px icon.
- Updated dependencies [980ecf0]
- Updated dependencies [67687e1]
  - @ui-organized/schema@3.1.0
  - @ui-organized/tokens@3.1.0
  - @ui-organized/utils@3.1.0

## 3.0.0

### Major Changes

- 7fa8db2: consolidated text and icon color tokens to content tokens

### Patch Changes

- Updated dependencies [7fa8db2]
  - @ui-organized/schema@3.0.0
  - @ui-organized/tokens@3.0.0
  - @ui-organized/utils@3.0.0

## 2.1.0

### Minor Changes

- c7949c8: Code and design parity for additional components

### Patch Changes

- Updated dependencies [c7949c8]
  - @ui-organized/schema@2.1.0
  - @ui-organized/tokens@2.1.0
  - @ui-organized/utils@2.1.0

## 2.0.0

### Major Changes

- Migrate all component primitives from Base UI to Ark UI (`@ark-ui/react`). This is a breaking change: component APIs, prop names, and composition patterns have changed throughout the library. Review usage against the new Ark UI-based components when upgrading from 0.1.x.

### Patch Changes

- Updated dependencies
  - @ui-organized/schema@2.0.0
  - @ui-organized/tokens@2.0.0
  - @ui-organized/utils@2.0.0

## 0.1.1

### Patch Changes

- a6391a4: Theme builder fixes, default palette and palette updates, overview details, and Google Analytics integration.
- Updated dependencies [a6391a4]
  - @ui-organized/schema@0.1.1
  - @ui-organized/tokens@0.1.1
  - @ui-organized/utils@0.1.1
