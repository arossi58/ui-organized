# @ui-organized/react-blocks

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

- 2301365: Right-to-left layout: every component stylesheet is now written in logical properties, so a page with `dir="rtl"` gets a mirrored layout, and a new `DirectionProvider` carries the direction into the interactive components. Nothing changes in a left-to-right page.
  - **Logical CSS:** core and table-core use `padding-inline-*`, `inset-inline-*`, `border-inline-*` and `text-align: start|end` where they used physical sides. That covers the Switch thumb, Input icons and add-ons, the Dialog close button, the vertical Tabs rail, the sidebar, the Select and Accordion triggers, the Combobox input's corners, the toast corner, and the table's headers, pinned edges, resize handles and column tools.
    - Effects that travel sideways run the other way under `dir="rtl"`: the Skeleton shimmer, the indeterminate Progress, the Marquee's edge fades, the Calendar's range band, the table's settings drawer and selection bar, and the Sheet's slide.
    - A stylelint rule now rejects physical sides in the published stylesheets. A deliberately physical rule, such as a compass-point resize handle, says why behind a disable comment.
  - **Mirrored glyphs:** the components' "previous" and "next" chevrons, breadcrumb separators, undo and list glyphs face the other way under `dir="rtl"`. `Icon` adds `icon--mirror` to them, and `Icon.css` flips that class; add it to your own icon for the same. TreeView's open chevron turns the matching way.
  - **Sheet `side`** gains `start` and `end`, which follow the direction, and `end` is the new default. In a left-to-right page `end` is the right edge, exactly as before. `left` and `right` are unchanged and stay physical. AppShell's sidebar sheet opens from `start`, and the tables' row-detail sheets and HeaderNav's menu from `end`.
  - **`DirectionProvider`** (React, Svelte and Vue) tells the interactive components the direction, so the parts they stamp with `dir` and the corners they place things in follow it. Wrap the app in `<DirectionProvider dir="rtl">` beside `<html dir="rtl">`; `useDirection()` reads it. Ark reads direction from its locale, so the provider passes Ark's locale on in a script of that direction (`en-US` becomes `en-Arab-US`), which formats dates and numbers as before. The toast still lands in the `bottom-end` corner under `rtl`, where zag would have put it bottom-right.
  - **Core** exports `MIRRORED_GLYPHS`, `isMirroredGlyph`, `ICON_MIRROR_CLASS`, `arrowStep(key, dir, orientation)`, `localeDirection(locale)` and `localeForDirection(locale, dir)`, plus the `Direction` type.

- 8475f87: `SplitSection`: a heading and its content beside a piece of media.
  - **The text and media sit side by side** once the section is 45rem wide, and stack, text first, below that. `mediaPosition` puts the media after the text (`end`, the default), before it (`start`) or above it at every width (`top`). `align` lines the two columns up on their centres or their top edges.
  - **The text comes first in the document** for `start` and `end`, so the heading leads for a screen reader too.
  - **The section is named by its title**, unless you pass `aria-label` or `aria-labelledby`.
  - **`actions` sit in a row under the description**, and `children` go under them: a checklist, an Accordion or a form.
  - **Each column is a size container of its own**, so a Grid or the title inside lays out against the column.

### Patch Changes

- 76cb485: `Container`: its gutter grows like a Section's. It was 20px at every width, so a Container placed between Sections sat 12px wider on each side than they did once they reached 45rem. It is now 20px, and 32px once the space it sits in is 45rem wide, and a Section's column takes the same rule, so the two line up at every width. A Container inside another, such as a narrower column in a Section, adds no gutter of its own and lines up with the content around it; before, it added 20px. A Section's column keeps its gutter wherever the Section is.
- 5d73653: `Pricing`: the plans in a row line up part by part. When one plan's description wraps to more lines than its neighbours', every plan's price, divider and button moves down with it, so they stay level across the row instead of only the buttons meeting at the foot. The plans share their rows through CSS subgrid; a browser without subgrid keeps the old layout. Stacked plans are spaced as before.
- Updated dependencies [6257272]
- Updated dependencies [79f647f]
- Updated dependencies [944abaf]
- Updated dependencies [3aaf44d]
- Updated dependencies [9e4f8d1]
- Updated dependencies [d69a517]
- Updated dependencies [b75e0ce]
- Updated dependencies [07e769a]
- Updated dependencies [5a757ec]
- Updated dependencies [fb5dc05]
- Updated dependencies [76cb485]
- Updated dependencies [72a8205]
- Updated dependencies [100648d]
- Updated dependencies [286ec9d]
- Updated dependencies [40ccd64]
- Updated dependencies [c91eba4]
- Updated dependencies [5d73653]
- Updated dependencies [820e568]
- Updated dependencies [d8cdd55]
- Updated dependencies [8475f87]
  - @ui-organized/blocks-core@6.3.0
