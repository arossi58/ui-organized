# @ui-organized/angular-blocks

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
