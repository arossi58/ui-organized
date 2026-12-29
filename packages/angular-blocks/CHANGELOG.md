# @ui-organized/angular-blocks

## 6.5.0

### Minor Changes

- 85b7d59: LogoCloud and Wizard take each item's content as data, as React's do. Without an item slot, each logo's own `logo` and each step's own `content` is drawn, so Svelte's LogoCloud no longer throws when it has no `itemLogo`. Svelte draws a string as text or renders a snippet; Vue draws a string, a component or a VNode; Angular a string or a `TemplateRef`. An `itemLogo` / `#item-logo` / `uioLogoCloudItemLogo` (and the Wizard's step content) still draws them when given.
- 85b7d59: Every package that renders against a token contract now ships it, as `@ui-organized/react` already did: `@ui-organized/<library>/token-contract.json` for the components, and `@ui-organized/<library>-charts`, `-blocks` and `-table` for the charts, blocks and data table. Each is the list of CSS custom properties a theme must define, generated from the stylesheets, so an app's own theme audit can check against the version it installed.

  The charts' contract also lists, under `optional`, the 16 scale steps a theme may define (`--color-chart-seq-1…7`, `--color-chart-div-1…9`), each with the chart colour a chart mixes in its place.

  A chart that mounts under a theme with no chart colours, such as one exported before the charts existed, now warns once: without `--color-chart-*` every series draws black, or not at all.

  `@ui-organized/core/contract` exports `LIBRARIES` and `mirrorPaths`, which its generators use to write each copy.

### Patch Changes

- 85b7d59: An Angular PinInput marked `required` marks every box `required`, as the other three libraries do, not only its hidden input. AuthForm's footer link, and the link beside a field, keep their element when they change, so a footer link whose click swaps "Sign up" for "Sign in" keeps focus instead of dropping it to the page.
- 85b7d59: Angular apps with server rendering and `provideClientHydration()` now hydrate cleanly (#246). Before, hydration stopped with NG0500 or NG0502 (in production, a TypeError) on 39 of the 186 component pages the report tested, and the component it stopped in stayed broken: a Select opened with no options, a PinInput scrambled what was typed. Two causes:
  - A part with nothing to show (an Icon whose name isn't registered, an empty FieldError, a closed Dialog) took its own element out of the page on the server too, so hydration found a comment where the template promised an element. On the server it now stays in the page, `hidden` and marked `data-absent`, and comes out in the browser as before.
  - Overlays (Dialog, AlertDialog, Sheet, Drawer, Popover, Menu, ContextMenu, HoverCard, Select, Combobox, ColorPicker, DatePicker and the date inputs' popover, FloatingPanel, Tour) attach their surface to the CDK's container at the end of `<body>` when they start, on the server too, which moves part of their view where hydration doesn't look. They now carry `ngSkipHydration` on their host: after a server render the browser renders them afresh, from the same markup, and hydrates the rest of the page.

- 85b7d59: Angular fixes that bring it back in line with React, Vue and Svelte:
  - **DatePicker** (#303): clicking a day, or pressing Enter or Space on it, now picks it. In multiple mode it adds or removes the day, and in range mode it starts or ends the range. A day outside `min`/`max`, or any day in a read-only picker, is still refused. Reopening the picker moves focus to the chosen day.
  - **Popups keep 8px from the window's edge** (#288), as Ark's do. This covers Tooltip, HoverCard, Popover, Menu, ContextMenu, Select, Combobox, DatePicker, ColorPicker, DateField and Tour. The test of whether a position fits now uses the same margin on all four sides, so a Select list a little wider than a full-width field opens at `bottom-start`, as in the other libraries. A ContextMenu opened near the right edge stays below or above the pointer and never moves beside it.
  - **Select and Combobox lists follow the field's width while open** (#234). A list opened in a wide window and kept open while the window narrowed used to keep its first width and run off the screen.
  - **Tour** (#291) starts with focus on its first control, the close button, as Ark's does. It no longer starts on the card itself.
  - **Focus returns after a dialog closes** (#327). A Dialog, AlertDialog, Sheet or Drawer opened by the page through `[open]`, without a trigger part, returns focus on close to whatever had it when the dialog opened. A Menu or ContextMenu item that opens a dialog first hands focus back to the menu's trigger, so the dialog keeps focus while the menu closes and returns it to the trigger afterwards.
  - **ColorPicker** (#289): the hue slider's thumb shows the pure hue, matching its track, and the alpha slider's thumb shows the colour with its transparency. Both used to show the opaque colour.
  - **Editable in Safari** (#309): Cancel discards the edit again, and in `enter` and `none` modes Save keeps it. Safari does not focus a clicked button, so the field's blur saved the edit before Cancel ran, or discarded it before Save ran.
  - **TagsInput** (#290) keeps showing its placeholder beside the tags.
  - **`align` no longer stays on the host as an attribute** (#293). On a div, an `align` attribute is HTML's old alignment, which aligned every line of the block's text. Fixed on Message, MessageGroup, Bubble, SectionHeader, Marker, Tooltip and every block with an `align` input.
  - **Careers** (#292): a job's location and type no longer carry a stray space before the separator dot.

- 85b7d59: Banner's and DetailHeader's countdowns keep time in all four libraries. They run on a clock of their own in blocks-core, `startCountdown`, instead of the library Timer, and look the same: the Timer's markup and classes, without zag's ids. The clock reads the date on every tick, so a countdown is right again the moment a computer wakes from sleep, where it used to stay behind by the time asleep (#274). It shows whole seconds rounded up and reaches zero at `to` itself: `onCountdownComplete` fires then, not a second later, without a zero showing for the last second (#273), and the countdown is gone, as one already over when the page loads always was, rather than left at zero. Given a later end after it has ended, a Vue or Svelte countdown counts one second a second, where it ran two or three times as fast (#272). The standalone Timer is unchanged.
- 85b7d59: Blocks no longer drop focus on the page when the control that has it is disabled or taken away (#238). Four buttons disable themselves while focused, and focus now moves to the control next to them: CommentThread's Post, once a sent comment clears the composer, hands it to the composer's field; ProductHeader's gallery arrows hand it to each other at the first and last picture; SettingsSection's Reset, once the caller sets `status` back to `idle`, hands it to the section's first control; AuthForm's "Send a new code", once the caller disables it, hands it to the code's first box. AuthForm also puts focus back in the field the form was sent from once a request that failed is done, since every field is disabled while `submitting`. Three things go away while focus is inside them, and focus moves to the nearest thing left: a dismissed Banner hands it to the next control after it (or the one before), and ResourcePage hands it to its table, at what a Tab into the table reaches, when its selection bar empties under focus and when the page deletes the row whose button opened the delete dialog. The buttons stay natively disabled, and focus only moves when it would otherwise be lost. blocks-core has the helpers behind this (`blockFocusFallback`, `blockRestoreFocus`, `blockFocusBeside`, `returnBlockFocus`, and each block's own rule, such as `resourceFocusFallback`).
- 85b7d59: Blocks keep their links, buttons and form controls when a page hands them equal data in new objects, as React's and Svelte's do. A refetch, or a parent that builds its arrays anew on every render, replaced each one in Angular and Vue, so a focused link or checkbox lost focus to the page. Angular's blocks made a new injector for every link each time their list changed, and Vue's made new components for the panels, slides and items they hand an Accordion, Tabs, Carousel or Marquee. Both now keep them by each item's key, as the Angular and Vue blocks already key the elements, and update them in place; an item that leaves the list takes its own with it.
- 85b7d59: Every blocks package now exports the same blocks-core helpers. `kanbanMove`, which applies a KanbanBoard move, was missing from Svelte and Angular, though their KanbanBoard docs use it (#223). `worstServiceState` was missing from Angular (#224). `BLOCK_BREAKPOINTS` and `BLOCK_WIDTHS` were exported by React alone and are now in all four. Importing them from `@ui-organized/blocks-core` still works.
- 85b7d59: A Steps item takes `disabled`: a step that can't be reached yet. Its trigger reads `aria-disabled="true"`, shows a not-allowed cursor and goes nowhere when pressed, but stays in the tab order and keeps announcing its state, which a `disabled` button would stop doing. Being markup, it is in a server render too.

  A linear Wizard uses it for the steps ahead, so a server-rendered Wizard now marks them before any script runs (#252). It used to add `aria-disabled` to the indicator's triggers once mounted, so the server's HTML had none.

- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [eca40e7]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
  - @ui-organized/blocks-core@6.5.0

## 6.4.0

### Minor Changes

- e4bd583: Breaking: no block takes an `eyebrow` any more, in React, Svelte, Vue or Angular. The prop (an input in Angular) is gone from every block that had one, and the shared `BlockHeadingProps` type no longer lists it, so a block's heading is its title, then its description. Remove `eyebrow` wherever you pass it to a block; TypeScript flags each one. ResourcePage no longer draws `.block-resource-page__eyebrow`, and blocks-core drops that class's rule.

  The library's own SectionHeader and PageHeader keep their `eyebrow`, so a Section you compose yourself can still have one.

- 87a4b53: SplitSection, Hero, FeatureGrid, Metrics, CallToAction, Prose and Footer in Svelte, Vue and Angular, each rendering the same markup as react-blocks. Slots are snippets in Svelte, named slots in Vue and projected content with marker directives in Angular (`uioHeroMedia`, `uioFooterBrand`). Router links go through a `link` snippet in Svelte, `linkAs` with a link's `to` in Vue, and an `ng-template uioBlockLink` holding an `a uioBlockLinkButton` in Angular.
- 8ccdc31: Pricing, FAQ, LogoCloud, Testimonials, ComparisonTable and HeaderNav, which completes the sixteen blocks in Svelte, Vue and Angular. Each renders React's markup and behaves the same: the period switch, the accordion, the carousel, the marquee and its pause button, and HeaderNav's panels and menu sheet.
  - **State:** Svelte binds `period` and `open` (`bind:period`), Vue takes `v-model:period` and `v-model:open`, and Angular `[(period)]` and `[(open)]`. Each also reports changes (`onPeriodChange`, `@period-change`, `(periodChange)`), and Pricing reports a chosen tier.
  - **Per-item content:** a logo comes in through `itemLogo` (Svelte), `#item-logo="{ item }"` (Vue) or `ng-template uioLogoCloudItemLogo` (Angular), and is drawn in every copy a marquee makes.
  - **Router links:** as in the first ten blocks, plus `ng-template uioHeaderNavLink` for Angular's bar links.

- 6fbf84c: Section, Container and Grid in Svelte, Vue and Angular. Each renders the same markup as react-blocks, styled by blocks-core's stylesheet: import `@ui-organized/<framework>-blocks/styles.css` after the library's styles, or in Angular list it in angular.json's `styles`.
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

### Patch Changes

- 07116ff: ChatPanel's error line has no whitespace in it while empty, so its composer is as tall as React's. A message's error has none around it either.

  Events draws a location with no leading space after the dot before it.

- 03ca1e9: The READMEs give the `initial` budget to set in `angular.json`: 2 MB warning and 2.5 MB error, as the Angular starter uses. A new app with one chart and the charts and blocks stylesheets goes over the default 1 MB.
- 3c08275: The Angular starter's blocks demo marks each Hero button as an action, so they sit apart in a row as React's do, and its two sections sit in the page's column with its gap between them instead of flush. Hero's docs show the same pattern: mark each action, not a wrapper.
- 89dce5a: The Angular packages are built with strict null checks, so their published types keep `| null` and `| undefined`. A strict app can bind `[(zoomRange)]` to a `signal<ChartZoomRange | null>(null)`, and a nullable signal to `description`, `syncId` or `view`, without TS2322.

  Inputs bound under another name, such as `[disabled]` and `[readOnly]`, are public, so an app with `strictInputAccessModifiers` (the `ng new` default) can bind them without TS2445.

  In a strict app, `(valueChange)` on Select, Tabs and SegmentedControl now types `$event` as `T | undefined`, which is what it always emitted: the event shares its name with the `value` model, which can be cleared. A handler that takes only `T` needs a guard (`$event !== undefined && pick($event)`).

- 421c260: The READMEs install `@ui-organized/tokens` (and React's the library) with the blocks package, since the setup imports both, and the Angular README says what to do about the CLI's default bundle budget.
- Updated dependencies [4485b49]
- Updated dependencies [c54d21d]
- Updated dependencies [875ef00]
- Updated dependencies [4d6a699]
- Updated dependencies [e4bd583]
- Updated dependencies [5a0d89a]
- Updated dependencies [5ed2290]
- Updated dependencies [43bd960]
- Updated dependencies [4e6ea52]
- Updated dependencies [1319a27]
- Updated dependencies [4b5e711]
- Updated dependencies [ca09098]
- Updated dependencies [d3733e6]
- Updated dependencies [d89bc49]
  - @ui-organized/blocks-core@6.4.0
