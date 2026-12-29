# @ui-organized/blocks-core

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

- 85b7d59: Banner's and DetailHeader's countdowns keep time in all four libraries. They run on a clock of their own in blocks-core, `startCountdown`, instead of the library Timer, and look the same: the Timer's markup and classes, without zag's ids. The clock reads the date on every tick, so a countdown is right again the moment a computer wakes from sleep, where it used to stay behind by the time asleep (#274). It shows whole seconds rounded up and reaches zero at `to` itself: `onCountdownComplete` fires then, not a second later, without a zero showing for the last second (#273), and the countdown is gone, as one already over when the page loads always was, rather than left at zero. Given a later end after it has ended, a Vue or Svelte countdown counts one second a second, where it ran two or three times as fast (#272). The standalone Timer is unchanged.
- 85b7d59: Blocks no longer drop focus on the page when the control that has it is disabled or taken away (#238). Four buttons disable themselves while focused, and focus now moves to the control next to them: CommentThread's Post, once a sent comment clears the composer, hands it to the composer's field; ProductHeader's gallery arrows hand it to each other at the first and last picture; SettingsSection's Reset, once the caller sets `status` back to `idle`, hands it to the section's first control; AuthForm's "Send a new code", once the caller disables it, hands it to the code's first box. AuthForm also puts focus back in the field the form was sent from once a request that failed is done, since every field is disabled while `submitting`. Three things go away while focus is inside them, and focus moves to the nearest thing left: a dismissed Banner hands it to the next control after it (or the one before), and ResourcePage hands it to its table, at what a Tab into the table reaches, when its selection bar empties under focus and when the page deletes the row whose button opened the delete dialog. The buttons stay natively disabled, and focus only moves when it would otherwise be lost. blocks-core has the helpers behind this (`blockFocusFallback`, `blockRestoreFocus`, `blockFocusBeside`, `returnBlockFocus`, and each block's own rule, such as `resourceFocusFallback`).
- 85b7d59: Components no longer depend on your app resetting `box-sizing`. In a page without a global `*, *::before, *::after { box-sizing: border-box }`, a part with a width and a border or padding came out larger than that width: the bordered Accordion, SignaturePad and Calendar's card were 2px wider than their container, a FloatingPanel was 2px wider and taller than the size it drags and resizes by, and a fullscreen Dialog ran 50px past the window. Every such part now sets `box-sizing: border-box` itself, so it renders the same with or without a reset.

  Pages with a reset, the docs site included, see no change. In a page without one, some parts get smaller to match what a page with one already showed: Checkbox and Radio controls are 18px rather than 22px, Select and Combobox popups are as wide as their trigger rather than 10px wider, Dialog sizes are their stated width (512px rather than 562px for `md`), Menu and ContextMenu popups start at 180px, ScrollArea's scrollbar is 10px rather than 14px, SignaturePad is its size's height, and Calendar's presets column is 144px. Among the blocks, ComparisonTable's feature column is 240px rather than 288px, BillingOverview's payment icon is 48×32px, ProductHeader's swatches are 32px, and ChatPanel's details column is 16rem.

- 85b7d59: In dark mode, error text and the red label of a destructive Menu or ContextMenu item, ghost destructive Button and Chip now reach 4.5:1 on every surface. Both tokens, `--color-status-error-message` and `--color-interactive-destructive-default-ghost`, move to `crimson.900` (#ff5e54) in dark mode. Before, Attachment's error text stood at 2.63:1 on the page and a Menu's Delete item at 4.32:1. Light mode is unchanged. The contrast test now holds both pairs at AA for every brand and neutral, not only in high contrast.

  The token stylesheet and every Theme Builder export now set `color-scheme` with each mode (`dark` on the default `:root`, `light` or `dark` on each `[data-theme]` block and inverse section). Scrollbars, form controls, autofill and native date pickers follow the theme, where before they stayed light on a dark page. The starters' `src/theme/` files carry both changes.

  LinkPage's link details are no longer faded to 80%. Faded, they fell under 4.5:1 on any brand whose button label stands below about 5.9:1 on its fill.

  Light-mode Tags with emphasis still fall short of 4.5:1. That gap is in the palette and is not changed here.

- 85b7d59: Bars, dots, thumbs and swatches stay visible in Windows high contrast mode, in all four libraries. High contrast repaints every background in the page's own background color, so anything drawn by a background alone disappeared: a Progress or Meter bar, a Range's rail and fill, an AngleSlider's ring, a Switch entirely, a checked Radio's dot, an indeterminate Checkbox's dash, the Carousel's dots, the SegmentedControl's chosen segment, Steps' circles and lines, a ScrollArea's thumb, a Splitter's handle, a Drawer's grabber, a field's required dot, the DataTable's column resize handles and the ColorPicker's swatches. They are now drawn in the high contrast theme's own colors: a track takes an outline, a fill or a chosen item takes the theme's highlight color, and a disabled one its disabled color. The ImageCropper's handles are filled, so they read over any photograph, and a ColorPicker swatch keeps its real color, since that color is what it offers. ServiceStatus's history ticks and legend show again too, but in one color, or the disabled color for no data: high contrast has no colors for the five states, so a tick's state stays in its label and tooltip, and the service's in its Tag. Nothing changes outside high contrast mode.
- 85b7d59: Right-to-left styles follow the page's `dir` after a Vite 8 build (#287). The stylesheets used `:dir(rtl)`, which Lightning CSS, Vite 8's CSS minifier, rewrites for older browsers into a list of `:lang()`s. In an app built that way, mirrored chevrons, Sheet slides, Calendar range bands, DataTable's pinned-column shadows and the other rules followed the page's language: a page with `dir="rtl"` and no right-to-left `lang` stayed unmirrored, and one with `dir="ltr" lang="ar"` mirrored. Angular's own build kept `:dir()` and was unaffected.

  The 22 rules now multiply by `--direction-sign`, which core's `base.css` sets to `1` or `-1` from the nearest `dir` attribute, and which every build leaves alone. It follows `dir` as `:dir()` did, a `dir="ltr"` island inside a right-to-left page included. The one difference: under `dir="auto"` these rules take the parent's direction instead of one read from the text. An app can multiply by `var(--direction-sign, 1)` in its own CSS for the same effect. Stylelint now bans `:dir()` in the library's stylesheets.

  On 6.4 or earlier, set Vite's `build.cssTarget` to `["chrome120", "safari16.4", "firefox121"]` to keep `:dir()` as written.

- Updated dependencies [eca40e7]
- Updated dependencies [85b7d59]
  - @ui-organized/tokens@3.8.0

## 6.4.0

### Minor Changes

- c54d21d: `BlockLinkData`, `BlockFeatureItemData`, `BlockMetricItemData` and `BlockFooterColumnData`: the link, feature, number and footer column shapes every blocks adapter takes, with text as strings. Each adapter extends them with its own slot fields, and react-blocks' own types widen the text to `ReactNode`, so data written to these shapes is valid in every framework.
- 4d6a699: The data shapes of Pricing, FAQ, LogoCloud, Testimonials, ComparisonTable and HeaderNav, with text as strings: `BlockPricingTierData`, `BlockPriceData`, `BlockPricingPeriodData` and `BlockActionData` (with `BlockButtonIntent`), `BlockFaqItemData`, `BlockLogoCloudItemData`, `BlockTestimonialItemData` and `BlockTestimonialAuthorData`, `BlockComparisonPlanData`, `BlockComparisonGroupData` and `BlockComparisonFeatureData`, and `BlockHeaderNavItemData`, a `BlockHeaderNavLinkData` or a `BlockHeaderNavGroupData`. A logo, in LogoCloud and Testimonials, is markup, so it stays a slot each adapter adds. react-blocks' own types widen the text to `ReactNode`, so data written to these shapes is valid in every framework.
- e4bd583: Breaking: no block takes an `eyebrow` any more, in React, Svelte, Vue or Angular. The prop (an input in Angular) is gone from every block that had one, and the shared `BlockHeadingProps` type no longer lists it, so a block's heading is its title, then its description. Remove `eyebrow` wherever you pass it to a block; TypeScript flags each one. ResourcePage no longer draws `.block-resource-page__eyebrow`, and blocks-core drops that class's rule.

  The library's own SectionHeader and PageHeader keep their `eyebrow`, so a Section you compose yourself can still have one.

- 5ed2290: Seven new blocks, in React, Svelte, Vue and Angular: FeatureTabs, Team, Timeline, Gallery, Banner, Awards and Integrations.
  - **FeatureTabs:** features as tabs or as an accordion beside one shared media area, each with its own title, description, link and media.
  - **Team:** people as a grid, cards, a list or an avatar wall, with links per person and a slot for an invitation in the last cell.
  - **Timeline:** dated entries down the page or across it, optionally alternating sides and revealing as they scroll in. It honours reduced motion.
  - **Gallery:** images as a grid, masonry or a carousel, with an optional lightbox that pages by arrow keys and returns focus to the image it opened from.
  - **Banner:** an announcement as a bar, a floating strip or a card, with a link, a dismiss button and a countdown through Timer. It takes a `brand` tone on top of a section's four.
  - **Awards:** recognition as a logo grid or a list, each with its issuer and year.
  - **Integrations:** a directory of tools as tiles or cards, with a category filter, a search field and a status region that announces the count.

  `@ui-organized/blocks-core` carries each block's styles, its data shapes and its logic (filtering, the lightbox's keys, the countdown's remaining time, the reveal observer), which every framework's adapter shares.

- 43bd960: Six new blocks, in React, Svelte, Vue and Angular: Contact (with ContactDialog), Locations, Wizard, CookieConsent, StatusPage and Reviews.
  - **Contact:** a form built from a list of fields, with topics, ways to get in touch, a captcha slot and a honeypot. It validates, moves focus to the first invalid field, and hands the caller the trimmed values; sending is the caller's. `ContactDialog` is the same form in a dialog.
  - **Locations:** places with addresses and details beside a slot for the caller's map. A selectable list tells the caller which place to show.
  - **Wizard:** steps with a step indicator, a `validateStep` check before moving forward, and focus and an announcement on each change.
  - **CookieConsent:** a banner or a modal dialog with a switch per category. Reject and accept carry the same weight, and storing the choice is the caller's.
  - **StatusPage:** a not-found, error, success or maintenance page, with a code, actions and a media slot.
  - **Reviews:** a rating summary with its distribution beside or above a list of reviews.

  `@ui-organized/blocks-core` carries each block's styles, data shapes and logic (validation, step order, consent, the distribution's shares), which every framework's adapter shares.

- 4e6ea52: Nine new content blocks, in React, Svelte, Vue and Angular: CollectionHeader, DetailHeader, BlogPosts, Portfolio, Careers, Events, Changelog, LinkPage and PageLoader.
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

- 1319a27: Six new commerce blocks, in React, Svelte, Vue and Angular: ProductCard, ProductGrid, ProductHeader, CategoryFilters, Cart and Checkout.
  - **ProductCard:** a product as one link, stacked or in a row, with its price, rating, badges and a quick-add button.
  - **ProductGrid:** cards in a grid or a list, with a sort control, a count and a toolbar slot.
  - **ProductHeader:** the top of a product page: a gallery with thumbnails, options as buttons, swatches or a select, a quantity and an add-to-cart form.
  - **CategoryFilters:** checkbox, single-choice and range groups with removable chips, shown in a Sheet where there is no room for the panel.
  - **Cart:** a drawer or a page of lines with quantities and removal, an order summary and an empty state.
  - **Checkout:** sections of fields and choices beside an order summary, with validation and focus on the first invalid control. Payment is a slot: the block never draws a card field.

  Money is text. No block formats, adds or converts an amount, and none stores a cart or sends an order: every change is reported through a callback.

- 4b5e711: Seven new app blocks, in React, Svelte, Vue and Angular: AuthForm, SettingsSection, BillingOverview, ProfileHeader, ResourcePage, DashboardPanel and ServiceStatus. They sit inside a product, not on a marketing page, and have their own "App Blocks" docs category.
  - **AuthForm:** sign in, sign up, forgot password, reset password and a one-time code as one block with a `mode`, centered or beside a media panel, with a slot for the caller's sign-in providers.
  - **SettingsSection:** a titled group of settings with a footer that knows about unsaved changes, plain, in a card, or marked as destructive.
  - **BillingOverview:** the plan, usage meters, the saved payment method as a summary, the next invoice, and a slot for past invoices. It never draws a card field.
  - **ProfileHeader:** an avatar, a name, details, stats and actions, plain or over a cover, with a slot for tabs.
  - **ResourcePage:** the frame of a list page: a header, saved views, search, a toolbar, the caller's table, a bulk-action bar, an edit Sheet and a delete dialog.
  - **DashboardPanel:** a card with a title, headline figures, a range control and a body for the caller's chart or table, with loading, empty and error states.
  - **ServiceStatus:** an overall banner, each service with its uptime ticks, incidents and planned maintenance.

  No block holds a session, calls an API or stores anything: signing in, saving, paying and deleting are reported through callbacks.

  A theme now supplies the status colours too: the blocks' token contract grew from 60 to 73 tokens, all `--color-status-*`, which every built-in theme already defines.

- ca09098: Seven new app blocks for collaboration and planning, in React, Svelte, Vue and Angular: ActivityFeed, CommentThread, ChatPanel, KanbanBoard, TodoList, EventCalendar and OnboardingChecklist.
  - **ActivityFeed:** what happened, as a feed or a timeline, grouped by day, with unread items and mark all read.
  - **CommentThread:** comments with one level of replies, a composer, a reply composer per comment, and delete.
  - **ChatPanel:** conversations beside a thread, or the thread alone, with suggestions, a typing marker and a composer that can stop a streamed reply.
  - **KanbanBoard:** columns of cards, moved by a "Move to" menu from the keyboard or by dragging, with work-in-progress limits. `kanbanMove` applies a move to the caller's columns.
  - **TodoList:** add, check, filter, remove and clear completed tasks.
  - **EventCalendar:** month, week, day and agenda views of the caller's events, with overlapping events laid out side by side.
  - **OnboardingChecklist:** setup tasks with progress, one open at a time, collapsible and dismissible.

  No block stores, sends or schedules anything: every change is reported through a callback, and every date and time is formatted by the caller.

  The blocks' token contract grew from 73 to 80, all tokens the library already defines: caption type, inverse content, the ghost interaction states and a radius.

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

- 4485b49: Blocks look the same whichever stylesheet loads last. A Svelte or Vue component imports its own CSS from its JS, so the bundler can put it after the blocks' stylesheet, and a block's rule that only matched a component's weight lost. SettingsSection `variant="card"` stacked its heading over its controls, and CategoryFilters indented its groups by 12px. The other overrides at a component's own weight now hold too: the linked titles in Awards, Entry, Careers, Events, ProductCard, Cart, Checkout and ActivityFeed, an Integrations tile, a Changelog change's link, a linked product rating and its stars' cursor, Reviews' stars, CategoryFilters' radio list, OnboardingChecklist's chevron, and the weight of a ComparisonTable plan's description.
- 875ef00: ActivityFeed and KanbanBoard stay inside their edges. The feed's list was drawn 8px past each side of the block, and the board's column scroller 4px, so either widened the page wherever it met the edge of the screen. A feed's items, and their hover fill, now sit inside the block, so their text starts 8px in from the heading's.
- 5a0d89a: The READMEs and package descriptions say what the blocks are now: marketing and app sections, in four libraries. React's README lists all 58 blocks, not the first 16, and blocks-core's names every adapter.
- d89bc49: Layout fixes found in the Theme Builder's example app.
  - Sidebar: the nav no longer shows a scrollbar, which took its width out of the collapsed rail and clipped the selected item. Instead, each edge fades while there are more pages past it.
  - Data table: columns no longer get narrower than their content at the table's real cell padding. A scaled-up spacing or a `lg` table used to cut the selection checkbox in half and truncate short headers ("O.."). Each column is now at least its padding plus room for its content, and its header label whole (up to 160px), so the table scrolls sideways instead. Pinned columns stay aligned.
  - Blocks: OnboardingChecklist's check is centred in its circle at any spacing. The Changelog's version column, Checkout's summary, the Locations map and the Reviews summary stick below a sticky HeaderNav rather than under it. The offset is `--block-sticky-offset`, which a page with a taller header can set.

- Updated dependencies [2875f23]
- Updated dependencies [ff1f490]
- Updated dependencies [90671da]
  - @ui-organized/tokens@3.7.0

## 6.3.0

### Minor Changes

- 6257272: `CallToAction`: a band that asks the reader to do one thing, usually the last before the footer.
  - **`actions`** are the buttons or links that do it. **`form`** is a slot for a sign-up form, set at up to 24rem wide; what goes inside it is the caller's. With both, the form comes first.
  - **`align`**: `center` (the default) stacks the heading over the actions. `start` aligns them to the start edge and, once there is 45rem of room, puts the actions and the form beside the heading at the end of the row.
  - **`variant`**: `plain` sets it on the section, and `card` puts it in a tinted, rounded panel, on the band's secondary surface or, on a subtle band, its primary one.
  - **`media`** goes under the heading and the actions.
  - **The title names the section**, and the heading comes before the actions in the document at every alignment.
  - blocks-core adds `blockCallToActionStyles`. Its token contract gains `--border-radius-06`, which core already supplies.

- 79f647f: `ComparisonTable`: a heading over a table of what each plan includes, a column a plan and a row a feature.
  - **`plans`** are `{ id, name, description?, badge?, action?, highlighted? }`. Each name heads its column; the descriptions and the buttons have rows of their own under the names, so the buttons line up. One `highlighted` plan has its column tinted from its name to its last value, and its button is primary; the rest are secondary, or as `action.intent` says.
  - **`groups`** are `{ id, title?, features }`, and each feature is `{ id, label, description?, values }`, its `values` keyed by plan id. `true` draws a check and `false` (or no value) a dash, each hidden from screen readers and read as `includedLabel` ("Included") or `excludedLabel` ("Not included"). Any other value, such as "90 days", is shown as it is. A titled group's name heads its rows.
  - **It is a real table**: a caption (the `title`, or `caption`), `th[scope=col]` for the plans and `th[scope=row]` for the features, so a screen reader reads every value with both.
  - **When the plans don't fit**, the table scrolls sideways in a group a keyboard can focus and scroll, named by the caption or by `label`, with the features held at the start. A group rather than a region: the section is already a region of the same name.
  - **`align`** centres the heading (the default) or starts it at the edge, and **`footer`** holds anything under the table.
  - blocks-core adds `blockComparisonStyles`, `comparisonValue` and `styles/comparison.css`. Its token contract gains `--color-interactive-focus`, which core already supplies.

- 944abaf: `FAQ`: a heading over a list of questions, each opening on its answer.
  - **`items`** are `{ id, question, answer }`, drawn as an Accordion. Each question is a level 3 heading holding its button, under the section's level 2 title, which also names the section.
  - **`layout`**: `stacked` (the default) centres the heading over the questions, held to 48rem. `split` puts the heading, and any `actions`, beside them once there is 45rem of room: in two fifths of the row, then a third from 60rem.
  - **`multiple`** (true by default), **`open`**, **`defaultOpen`** and **`onOpenChange`** take and report question ids. **`accordionVariant`** picks rules between questions, one bordered box, or a card each; on a subtle band a boxed list takes the primary surface, so it stands apart.
  - **`footer`** goes under the questions, such as where to ask one that isn't listed.
  - blocks-core adds `blockFaqStyles` and the `BlockFaqLayout` type.

- 3aaf44d: `LogoCloud`: the names a product is known by, as a row of logos under or beside a line that says who they are.
  - **`logos`** are `{ id?, name, logo, href? }`. `name` is the logo's accessible name: each is drawn as a picture with that name, so an SVG or image inside needs no text of its own. A logo with `href` (or `render`) becomes a link, as a block's other links do.
  - **`variant`**: `grid` (the default) sets the logos in equal cells that wrap, two across, then three from 30rem, then `columns` from 45rem. Left unset, `columns` is the count up to six, or whichever of six, five or four leaves the fullest last row. `marquee` scrolls them in one row through the library's Marquee, whose edges fade into the band's own surface, and which pauses on hover. Logos in a marquee are never links: a moving target is hard to hit, and the copies Marquee draws to fill the row can't hold focus.
  - **`align`**: `center` (the default) centres the title over the logos. `start` starts it at the edge and, once there is 45rem of room, moves it beside them.
  - **`title`** is optional. With one, it names the section; without one, give the section an `aria-label`.
  - blocks-core adds `blockLogoCloudStyles`, `logoCloudColumns` and the `BlockLogoCloudVariant` and `BlockLogoCloudColumns` types. Its token contract gains `--color-content-tertiary`, which core already supplies.

- 9e4f8d1: `Metrics`: a heading over a row of numbers, each a Stat.
  - **`items`** are typed as Stat's own props: a `label` and `value`, and an optional `delta`, `trend`, `sentiment`, `trendLabel` and `description`. Values come in already formatted.
  - **`variant`**: `plain` sets each number on the section, and `cards` puts each in a Card, one height per row.
  - **`columns`** (2, 3 or 4) defaults to one per item. A number is narrower than a feature, so the row goes two across from sm and shows all its columns from md, a step ahead of Grid. Narrower than sm it is one column.
  - **`align`** centres the heading and the numbers. `footer` goes under the row, such as a SectionFooter with a source.
  - **The numbers are a list**, and the section is named by its title. A delta's direction is written out for a screen reader, as Stat does.
  - blocks-core adds `blockMetricsStyles` and `metricsColumns()`.

- d69a517: `Prose`: type for rich text, such as an article's body from Markdown or a CMS.
  - **It styles the elements Markdown writes**: `h2`, `h3`, `h4`, `p`, `ul`, `ol`, `blockquote`, `pre`, `hr`, `table` and `figure`, as its direct children, and the items of its lists. A component placed among them, such as an Alert or a CodeBlock, keeps its own look. Links, inline code and images inside the text take Prose's look only when they have no class of their own, so a link Button or a Kbd in a sentence is left alone.
  - **It owns the space between its children**, components included: more before a heading and less after one, and more around anything that isn't running text.
  - **`size`** is `md` (the default), with the text in body-medium, or `lg`, in body-large, each with its headings a step or two above. Every value is a core token.
  - **Links** are underlined as well as coloured, in the brand's text colour, as on Button's link intent. **Inline code and `pre`** sit on a translucent wash, so they show on a default, subtle or inverse band alike.
  - **Not a section**: put it in one, ideally of width `sm`, so lines stay short enough to read. `render` swaps its `<div>` for an `<article>`, and `dangerouslySetInnerHTML` takes a CMS's sanitised HTML.
  - Every rule weighs one class, so a page's own class, loaded after, overrides it.
  - blocks-core adds `blockProseStyles`, the `BlockProseSize` type and `styles/prose.css`. Its token contract gains core's body and heading type tokens, `--color-surface-overlay-primary`, and three spacing and three radius steps, all of which core already supplies.

- b75e0ce: `Testimonials`: what customers say about a product, each quote with the person who said it and their rating if there is one.
  - **`items`** are `{ id?, quote, author: { name, description?, avatar? }, rating?, logo? }`. Each quote is a figure: its words a blockquote and its author the caption, drawn as an AvatarLabel whose name and role wrap rather than trail off. A string `quote` is set as one paragraph.
  - **`rating`** is drawn as stars out of `ratingMax` (5 by default), rounded to a whole star. The stars are hidden from screen readers and the rating is written out instead, as "Rated 4 out of 5"; `ratingLabel(rating, max)` changes the words.
  - **`variant`**: `grid` (the default) sets the quotes in cards, one column, then two from 45rem, then three from 60rem when there are three or more (or as `columns` says). `carousel` shows `perSlide` at a time through the library's Carousel, named by `label`: one to a slide is set large with no card, two or three are cards side by side. `marquee` scrolls the cards in one row through the library's Marquee, with a button that pauses it (`pauseLabel`, `playLabel`) and a pause while hovered; for readers who prefer less motion it does not move at all, and its quotes wrap into rows. `featured` sets each quote large with no card, under its `logo` if it has one.
  - **`align`**: `center` (the default) centres the heading and a featured quote. Quotes in cards always start at the edge.
  - **`footer`** holds anything under the quotes, such as a link to every review.
  - **`title`** is optional. With one, it names the section; without one, give the section an `aria-label`.
  - blocks-core adds `blockTestimonialsStyles`, `testimonialsColumns`, `testimonialStars`, `testimonialRating` and the `BlockTestimonialsVariant` and `BlockTestimonialsColumns` types. Its token contract gains `--color-interactive-inactive-02` and `--spacing-space-01`, which core already supplies. Its stylesheet now has one media query, `prefers-reduced-motion: reduce`, for the marquee; every layout rule is still a container query.

- 07e769a: Blocks: hooks that fit them to a page's own layout. Set `--block-width-sm`, `-md` or `-lg` to redefine a width, `--block-padding-sm`, `-md` or `-lg` to give a Section's padding step one value (or two, start and end) at every width, and `--block-gutter` for the space beside the column. The blocks read them and never declare them, so they apply to everything inside wherever they are set, and unset they change nothing. They are listed in blocks-core's `BLOCK_HOOKS`, and under `hooks` in its `token-contract.json`, apart from the tokens a theme must supply.

  core: `deriveContract` takes `{ hooks }`, a pattern for a package's own optional custom properties, which stay out of `required` while every use has a fallback. Its `var()` parsing now reads a fallback that holds another `var()` or a `calc()` to its own closing paren.

- 5a757ec: Blocks: `tone="none"`. Every block's `tone` now takes `none`, which paints no surface, so the block sits on whatever the page paints behind it: its own background colour, an image or a pattern. The text and controls keep the page's colours, as with `default`, so the page's background has to give them the contrast a surface would. blocks-core's `BlockTone` and `blockSectionStyles` gain the value (`block-section--none`).
- fb5dc05: Marketing blocks, as two new packages in the 6.x lockstep. They start with the layout every block is built on.
  - **`@ui-organized/blocks-core`** holds the framework-free half: the `block-` class contract, `BLOCK_BREAKPOINTS` and `BLOCK_WIDTHS`, and the whole stylesheet. Its token contract asks a theme for nothing that `@ui-organized/core` doesn't already.
  - **`@ui-organized/react-blocks`** has three components:
    - **`Section`** is a full-width band with a surface (`tone`: `default`, `subtle` or `inverse`), vertical `padding` and a centred column of a set `width`. `tone="inverse"` takes the page's other mode through the `data-tone="inverse"` rules every theme now carries.
    - **`Container`** is the centred column on its own.
    - **`Grid`** has one to four equal columns.
  - **Layout responds to the container, never the viewport.** A Section and a Container are size containers, and the layout steps up at 30, 45 and 60rem of their width. So a block in a narrow preview frame or a sidebar takes its narrow layout whatever the window's size.
  - **Every root forwards its ref and takes a `render` element**, such as `<footer />` or `<ul />`, to change its host.
  - **One stylesheet import:** `@ui-organized/react-blocks/styles`, after the component styles. `@ui-organized/react` is a peer.

- 72a8205: `FeatureGrid`: a heading over a grid of features.
  - **`items`** are typed: a `title`, and an optional `description`, `icon` (drawn in a FeaturedIcon), `media`, `action` (a `BlockLink`) and `span`.
  - **`variant`**: `plain` sets each feature on the section; `cards` puts each in a Card, one height per row, with the links level at the foot; `bento` uses Cards that span columns (`span.columns`, 2 to 4) and rows (`span.rows: 2`).
  - **Spans never reorder.** A span is clamped to `columns`, and to 2 while the grid shows two columns, and rows span only once the grid shows all its columns, so a narrow bento is a plain list in the same order.
  - **`columns`** (2, 3 or 4, default 3) steps down with the section, as Grid does. `align` centres the heading and the features.
  - **The features are a list**, and each title is a heading one level below the section's. The section is named by its title.
  - **`footer`** goes under the grid, usually a SectionFooter. `renderLink` renders item actions without their own `render`.
  - blocks-core adds `blockFeatureGridStyles` and `featureSpanClass()`.

- 100648d: Footer: `variant="inline"`. The brand, the links, the legal line, the legal links and the social slot sit on one row, spread across it, and wrap onto more lines when there isn't room, at any width. It suits a small site with a few links. There are no top and bottom rows, so nothing is ruled off, and the tagline and newsletter, which belong to the stacked variants, aren't shown. blocks-core's `BlockFooterVariant` and `blockFooterStyles` gain the value (`block-footer--inline`).
- 286ec9d: `Footer`: the foot of a page, with the brand, the site's links and a legal row.
  - **It renders a `<footer>`**, the page's footer landmark outside `main`. `render` swaps the element, as on every block.
  - **`variant`**: `columns` sets links under headings beside the brand from the md breakpoint, as many columns to a row as fit at 8rem; `simple` sets one row of `links`, level with the brand. It defaults to `columns` when you pass `columns`, and `simple` otherwise.
  - **The links are a nav** named "Footer" (`navLabel` renames it), and each column's title is a heading at `headingLevel`, 2 by default. Links are `BlockLink`s, rendered as `link-neutral` Buttons through their own `render` or the block's `renderLink`.
  - **`brand`, `tagline` and `newsletter`** fill the column beside the links; `newsletter` is a slot for your own form.
  - **The legal row**: `legal` (the copyright line), `legalLinks` and `social` (a slot, such as icon buttons), ruled off under the links and on one line from md.
  - blocks-core adds `blockFooterStyles` and the `BlockFooterVariant` type.

- 40ccd64: `HeaderNav`: the bar across the top of a page, with the brand, the site's links and the actions.
  - **It renders a `<header>`**, the page's banner landmark outside `main`. `render` swaps the element, as on every block.
  - **`items`** are links straight to a page and groups (`{ label, links, columns }`) that open a panel of links. A link takes the `BlockLink` fields plus a `description` and an `icon` for the panel. Links render through their own `render` or the block's `renderLink`.
  - **Where the bar is wide enough** the items are a `NavigationMenu`. **Where it isn't**, they fold behind a menu button into a right-hand `Sheet`, in the bar's order, with each group an accordion section. The `actions` fold with them to the sheet's foot, since a phone's bar seldom fits the brand, two buttons and the menu button. With no `items` there is nothing to fold and the actions stay.
  - **`collapseBelow`** (`md` by default, or `lg`) sets where it folds. The fold is CSS alone, a container query on the bar's width, so the server's markup is right at every width.
  - **The sheet** opens and closes through `open`, `defaultOpen` and `onOpenChange`. It closes when a link in it is followed, after the link's own handler, and when the bar grows past the fold.
  - **Both navs are named "Main"** (`navLabel`), and only one is in the accessibility tree at a time. `menuLabel` ("Open navigation") and `sheetTitle` ("Menu") translate the rest.
  - **`sticky`** keeps it at the top as the page scrolls. It always sits over the sections after it, at `--block-header-nav-z-index` (10), so an open panel isn't painted over.
  - blocks-core adds `blockHeaderNavStyles` and the `BlockHeaderNavCollapse` type.

- c91eba4: `Hero`: the top of a marketing page, with a badge, a title, a lead, the main actions and media.
  - **`align="center"`**, the default, centres the text and puts the media under it at every width. **`align="start"`** aligns the text to the start edge and puts the media beside it once the section is 45rem wide.
  - **The title is an `h1`** unless `headingLevel` says otherwise, and it names the section unless you pass `aria-label` or `aria-labelledby`.
  - **The title steps up with its container:** display-medium, display-large from 30rem and display-xlarge from 60rem. With `align="start"` it steps against its own column, so beside the media it stays a size smaller.
  - **`badge`** sits above the title (a `TagGroup` or a `Tag`), and **`children`** go under the actions, for a line of proof such as avatars or a rating.
  - A hero takes the section's `lg` padding by default.

- 820e568: `Pricing`: a heading over a card per plan.
  - **`tiers`** are typed: an `id`, a `name`, a `price` and the `action` at the card's foot (a `BlockLink` with an optional `intent`), plus an optional `description`, `features`, `badge` and `highlighted`.
  - **Amounts arrive formatted.** A `price` is `{ amount, unit?, note? }`, or a record of them keyed by period. The block does no currency maths; blocks-core's `resolveTierPrice()` picks the one a tier shows, and a tier with no price for the chosen period shows none rather than another period's.
  - **`periods`**: with two or more, a SegmentedControl above the plans switches every price at once and shows the chosen period's `badge`. The period is controlled (`period`, `onPeriodChange`) or not (`defaultPeriod`); `periodLabel` names the switch, "Billing period" by default.
  - **`onTierSelect(tierId, period)`** reports which plan was chosen, and in which period, after the action's own `onClick`.
  - **The highlighted plan** is a raised Card with a brand edge, and its button is primary; the others' are secondary.
  - **One column per plan**, up to four. One to three plans stay in a single column, at most 32rem wide, until they all fit side by side; four go two by two first. A row of plans shares one height, with the buttons level at the foot.
  - blocks-core adds `blockPricingStyles`, `pricingColumns()` and `resolveTierPrice()`.

- d8cdd55: SectionHeader: type hooks. Each part reads `--section-header-{eyebrow,title,description}-{font-family,font-size,font-weight,line-height,color}`, so a page can give every header its own type, at every size, without overriding the parts' classes. They are CSS only, so all four libraries have them. Nothing declares them: set them on `:root`, a page wrapper or one header, and they reach every header inside. Unset, each part keeps its size's text class exactly. core exports the list as `SECTION_HEADER_HOOKS`, and its `token-contract.json` lists them under `hooks`, apart from the tokens a theme must supply. The blocks' heading rules read the title's size and line height too, so a page's title size holds inside a block.
- 8475f87: `SplitSection`: a heading and its content beside a piece of media.
  - **The text and media sit side by side** once the section is 45rem wide, and stack, text first, below that. `mediaPosition` puts the media after the text (`end`, the default), before it (`start`) or above it at every width (`top`). `align` lines the two columns up on their centres or their top edges.
  - **The text comes first in the document** for `start` and `end`, so the heading leads for a screen reader too.
  - **The section is named by its title**, unless you pass `aria-label` or `aria-labelledby`.
  - **`actions` sit in a row under the description**, and `children` go under them: a checklist, an Accordion or a form.
  - **Each column is a size container of its own**, so a Grid or the title inside lays out against the column.

### Patch Changes

- 76cb485: `Container`: its gutter grows like a Section's. It was 20px at every width, so a Container placed between Sections sat 12px wider on each side than they did once they reached 45rem. It is now 20px, and 32px once the space it sits in is 45rem wide, and a Section's column takes the same rule, so the two line up at every width. A Container inside another, such as a narrower column in a Section, adds no gutter of its own and lines up with the content around it; before, it added 20px. A Section's column keeps its gutter wherever the Section is.
- 5d73653: `Pricing`: the plans in a row line up part by part. When one plan's description wraps to more lines than its neighbours', every plan's price, divider and button moves down with it, so they stay level across the row instead of only the buttons meeting at the foot. The plans share their rows through CSS subgrid; a browser without subgrid keeps the old layout. Stacked plans are spaced as before.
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
