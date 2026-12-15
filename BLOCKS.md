# Blocks

Marketing sections built from the component library: a section band, a centred
column, a grid, a split section, a hero, a feature grid, pricing, metrics, a
call to action, an FAQ, a logo cloud, testimonials, a comparison table, type for rich text, a footer and a header nav; then feature tabs, a team, a timeline, a gallery, a banner, awards and integrations; then a contact form, locations, a wizard, cookie consent, a status page and reviews; then a collection header, a detail header, blog posts, a portfolio, careers, events, a changelog, a link page and a page loader; then a product card, a product grid, a product header, category filters, a cart and a checkout; then the app blocks: an auth form, a settings section, a billing overview, a profile header, a resource page, a dashboard panel and a service status; then an activity feed, a comment thread, a chat panel, a kanban board, a todo list, an event calendar and an onboarding checklist. One core and four adapters:

| Package                        | What it holds                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@ui-organized/blocks-core`    | The whole stylesheet, the class recipes (`blockSectionStyles`, `blockContainerStyles`, `blockGridStyles`, `blockSplitStyles`, `blockHeroStyles`, `blockFeatureGridStyles`, `featureSpanClass`, `blockPricingStyles`, `pricingColumns`, `blockMetricsStyles`, `metricsColumns`, `blockCallToActionStyles`, `blockFaqStyles`, `blockLogoCloudStyles`, `logoCloudColumns`, `blockTestimonialsStyles`, `testimonialsColumns`, `testimonialStars`, `testimonialRating`, `blockComparisonStyles`, `comparisonValue`, `blockProseStyles`, `blockFooterStyles`, `blockHeaderNavStyles`), `resolveTierPrice`, the breakpoints, widths and hooks, and the shared types. No framework. |
| `@ui-organized/react-blocks`   | `Section`, `Container`, `Grid`, `SplitSection`, `Hero`, `FeatureGrid`, `Pricing`, `Metrics`, `CallToAction`, `FAQ`, `LogoCloud`, `Testimonials`, `ComparisonTable`, `Prose`, `Footer`, `HeaderNav`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `@ui-organized/svelte-blocks`  | The same blocks in Svelte 5, every one of React's.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `@ui-organized/vue-blocks`     | The same blocks in Vue 3.5, every one of React's.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `@ui-organized/angular-blocks` | The same blocks in Angular 21 as standalone attribute components, every one, each `Uio`-prefixed (`UioHero`, `UioPricing`, `UioHeaderNav`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

Svelte, Vue and Angular have their own adapters, `@ui-organized/svelte-blocks`,
`@ui-organized/vue-blocks` and `@ui-organized/angular-blocks`. Each renders the
same markup as react-blocks from its own library's components, and the parity
harness compares them (see [Ports](#ports)). A block a port doesn't ship yet goes
in `REACT_ONLY` in `tooling/code-connect/test/scanner.test.ts`.

All five packages are in the 6.x lockstep: the `fixed` group in
`.changeset/config.json`.

```ts
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-blocks/styles"; // after the component styles
```

Svelte and Vue import `@ui-organized/<framework>-blocks/styles.css` after
`@ui-organized/<framework>/styles.css`. Angular lists
`@ui-organized/angular-blocks/styles.css` in angular.json's `styles`, after the
library's. Every one of them is blocks-core's stylesheet, copied by
`scripts/copy-styles.mjs`.

## Rules every block follows

- **Classes start with `block-`.** `.container`, `.grid`, `.section` and `.hero`
  collide with Tailwind and Bootstrap. `layout.test.ts` fails on any selector
  that doesn't start with `.block-`.
- **Layout follows the container, never the window.** `.block-section` is a
  `block-section` size container and every `.block-container` is a
  `block-content` one. Rules step at named `@container` queries only, at
  `BLOCK_BREAKPOINTS`: sm 30rem, md 45rem, lg 60rem. `layout.test.ts` rejects
  any other width, and every `@media` query but `prefers-reduced-motion`, which
  a moving block (the Testimonials marquee) must honour. That is what gives the
  docs' 390px Mobile stage and the 340px usage cards the narrow layout.
- **A section can't query itself**, so padding lives on its inner column
  (`.block-section__inner`), which is a `block-content` container too.
- **Nor can a Container**, and a bare one between sections has no container
  around it. So its gutter (20px, 32px from md) is a `clamp()` on a padding
  percentage, which measures the box the Container sits in, not an `@container`
  query. A Section's column takes it too, so the two line up, and a Section's
  padding steps the same way. A Container inside another adds no gutter of its
  own. `layout.test.ts` holds both steps to `BLOCK_BREAKPOINTS.md`.
- **No `@container` rule restyles a column** (`.block-section__inner` or a
  `.block-container`). Chromium (149) stops updating viewport units inside a
  container whose layout an outer container query sets: with a fluid gutter,
  such as `--block-gutter: 4vw`, every `vw` size in a Section kept its first
  value through each resize. Firefox and WebKit are unaffected. Style what sits
  in the column from a query instead; `layout.test.ts` fails on a column
  selector inside one.
- **A size container is a stacking context**, so every section paints as a
  layer of its own, in document order. Anything that hangs out of a block, such
  as HeaderNav's panels, needs the block's root positioned with a z-index
  (`--block-header-nav-z-index`), or the next section paints over it.
- **Widths** are sm 40rem, md 60rem, lg 72.5rem and full (none), mirrored in
  `BLOCK_WIDTHS`.
- **Hooks fit the blocks to a page's own layout.** `BLOCK_HOOKS` lists them:
  `--block-width-sm|md|lg`, `--block-padding-sm|md|lg` (one value or two, start
  and end, at every width) and `--block-gutter`. The stylesheet reads each with
  today's value as the fallback and never declares one, so a hook set on
  `:root`, a page wrapper or one section inherits down, and unset it changes
  nothing. Declaring a default at `:root` instead would resolve the spacing
  tokens there and lose a scoped theme, such as the Theme Builder preview's.
  `token-contract.json` lists them under `hooks`, apart from the tokens a theme
  must supply, and `contract.test.ts` holds that list to `BLOCK_HOOKS`. A new
  hook is a `--block-` property read with a fallback on every use: read bare
  once, it lands in `tokens` and fails the contract test.
- **Tokens come from core's contract only.** `contract.test.ts` fails on a token
  `packages/core/token-contract.json` lacks, so no theme needs anything new.
  Core has no `space-10`, `space-12` or `space-32`: write
  `calc(var(--spacing-space-06) * 2)` for 48px.
- **Tone.** `default` and `subtle` are the page's surfaces. `inverse` sets
  `data-tone="inverse"` (through `blockToneAttributes`), and the tokens'
  inverse rules give the element the other mode (the docs' Theming page,
  "Inverse sections"). A toned
  root redeclares `color: var(--color-content-primary)`, because an inherited
  computed colour doesn't flip. Inverse doesn't nest: it always resolves
  against `<html>`. `none` paints no surface, so a block sits on whatever the
  page paints behind it; every block takes it through Section.
- **Overriding a library component inside a block** weighs at least (0,2,0),
  such as `.block-container .section-header--lg .section-header__title`, so it
  holds in either import order.
- **No default copy, no router, no analytics.** Content comes in as typed props
  and slots. Links are `BlockLink` objects whose `render` is the caller's own
  `<Link>` or `<button>`; `blockLink()` renders them as `Button
intent="link-neutral"` and chains the link's `onClick` with the element's,
  because Button's `render` clone overwrites the element's own.
- **Every root forwards its ref** and takes `render` to swap its host element.

## Checklist for a new block

One PR per block, stacked. Each must:

1. **blocks-core:** add `src/styles/<block>.css` and import it from
   `src/index.ts`; add a recipe to `styles.ts` if the block has variants; run
   `pnpm --filter @ui-organized/blocks-core gen:contract`.
2. **react-blocks:** add `src/components/<Block>/` (`.tsx`, `.types.ts`,
   `index.ts`), export it from `src/index.ts`, and test it in jsdom, including a
   hydration check. Zag-backed components (SegmentedControl, Sheet, Accordion)
   need `ResizeObserver` and `CSS.escape`, which jsdom lacks: `blocks.test.tsx`
   and `smoke-blocks.mjs` stub both.
3. **Story:** `apps/storybook/src/stories/<Block>.stories.tsx`, titled
   `Components/Blocks/<Block>`, `layout: "fullscreen"`, with an `Inspect` story
   tagged `dev`. Then update the visual baselines. A block that shows a brand
   shows UI Organized's own, never an invented one: `UIOrganizedBrand` or
   `UIOrganizedLogo` from `apps/storybook/src/brand.tsx`, which the docs' usage
   examples import too, and `_Brand/Logomark` in Figma.
4. **Usage guide and examples:** `tooling/code-connect/src/usage/guides/<slug>.ts`
   (plus `slugs.ts` and `usage/index.ts`) and
   `apps/marketing/src/docs/usage/examples/<slug>.tsx` (plus its `index.ts`). At
   least two do/don't pairs that fit the 340px card, with no industry words and
   no em dashes. A block that folds narrower than the card, such as HeaderNav,
   shows its open sheet with `containOverlays`.
5. **Interaction:** cases in `apps/storybook/interaction/blocks.spec.ts` for what
   a screenshot can't show: layout at the breakpoints, inverse, focus.
6. **Smoke:** use the block in `examples/blocks-smoke/src/main.jsx` and assert it
   in `scripts/smoke-blocks.mjs`. A block that brings a new zag machine grows the
   bundle: re-measure it, set `budgetKb` about 15% above, and say why in the
   comment over it.
7. **Lists:** add the slug to `BLOCK_SLUGS` in `scripts/quality/affected.mjs`, the
   components to `REACT_ONLY`, and one to the page count in
   `tooling/code-connect/test/framework-specs.test.ts`. Run
   `pnpm --filter @ui-organized/code-connect scan`, stage `manifest/`, and update
   the marketing registry snapshot.
8. **Example app:** use the block on a page of the Theme Builder's example app
   (`apps/marketing/src/tools/theme-builder/preview/example-app/`). Once the scan
   puts the block in the manifest, the app's `coverage.test.ts` fails until a page
   imports it. A library component the app then reaches only through a block,
   the way NavigationMenu is only in HeaderNav, goes in that test's `RENDERED_BY`.
9. **Changeset:** a minor for blocks-core and react-blocks.
10. **Figma:** the block in the library file's `📁 Blocks` group, built from
    instances of the existing components, its axes as variants, every text layer
    on a text style and every fill on a variable.
11. **Ports:** the block in svelte-blocks, vue-blocks and angular-blocks, by the
    contract below, with a parity case (`tooling/parity/src/cases/<Block>.tsx`,
    the Svelte and Vue fixtures it imports), a browser scenario
    (`browser/scenarios/<Block>.ts`) and an Angular fixture
    (`browser/fixtures/angular/<slug>.fixture.ts`, listed in that folder's
    `index.ts`). Use it in each port's smoke app (`examples/<framework>-blocks-smoke`),
    and take it out of `REACT_ONLY`.

## Ports

React is the reference: a port renders the same elements, classes and
attributes, and the parity harness fails it on any difference it wasn't told to
allow. A port takes blocks-core's recipes (`blockSectionStyles`, `cx` and the
rest) and its own library's components, never its own CSS.

| React                                             | Svelte 5                                                                                           | Vue 3.5                                                                                                                                                    | Angular 21                                                                                                                    |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Where                                             | `src/lib/components/<Block>/<Block>.svelte` and `index.ts`; props in the shared `src/lib/types.ts` | `src/components/<Block>/<Block>.vue` and `index.ts`; props in the shared `src/types.ts`                                                                    | `src/lib/<block>.ts`, exported as `Uio<Block>`                                                                                |
| Text props (`title`, `description`, `label`)      | `string`                                                                                           | `string`                                                                                                                                                   | `string` input                                                                                                                |
| A slot (`media`, `actions`, `footer`, `children`) | `Snippet` prop (`children` for the default)                                                        | named slot (`#media`, default slot)                                                                                                                        | `<ng-content select="[uio<Block><Slot>]">` plus a marker directive per slot                                                   |
| A per-item rich field (`item.media`)              | `item<Field>?: Snippet<[item, index]>` on the block                                                | scoped slot `#item-<field>="{ item, index }"`                                                                                                              | `ng-template[uio<Block>Item<Field>]` with `let-item`, read by `contentChild`                                                  |
| `render` (another host element)                   | `as?: string`, through `<svelte:element>`                                                          | `as?: string`, through the internal `BlockHost`, which calls `h()` with the tag (never `<component :is>`, which would find an app's global `Footer` first) | the bare attribute selector (`[uioSection]`), so any element hosts it: React's `render={<footer />}` is `<footer uioSection>` |
| `BlockLink.render` / `renderLink` (a router link) | `href` (SvelteKit routes plain anchors), or a block-level `link?: Snippet<[BlockLink, props]>`     | a block-level `linkAs` (`RouterLink`) with the link's `to`, like Item's `linkAs`                                                                           | a block-level `ng-template[uioBlockLink] let-link`, so `routerLink` stays in the caller's template                            |
| A callback (`onTierSelect`)                       | the same callback prop                                                                             | an emit of the same name without `on` (`tierSelect`, heard as `@tier-select`)                                                                              | an output of the same name without `on` (`(tierSelect)`)                                                                      |
| `className`                                       | `class`                                                                                            | `class` (falls through)                                                                                                                                    | `class` on the host                                                                                                           |
| `ref`                                             | none, as the Svelte library has none                                                               | none, as the Vue library has none                                                                                                                          | the host element                                                                                                              |

Port rules:

- **The data types live in blocks-core.** Item, link and tier shapes are defined
  there with `string` text. React's own types widen the text fields to
  `ReactNode`; a port re-exports blocks-core's shapes and adds its slot props.
- **Defaults match React's exactly**, including the English defaults of
  screen-reader `*Label` props.
- **A block's own attributes win over the caller's**, as in React's
  `renderHost`: an inverse Section's `data-tone` beats a caller's. Vue blocks
  set `inheritAttrs: false` and bind `hostAttrs()`, because Vue's own
  fall-through would put the caller's last; Svelte spreads the rest props
  first.
- **No new dependencies:** a port depends on blocks-core and peers on its own
  library, nothing else.
- **Angular:** standalone and zoneless. Host class bindings are literal strings.
  A part's own `(click)` runs before the caller's, so a block that must react
  after the caller uses the library's `controlled` modes. A host's recipe goes
  through a `[class]` host binding, which keeps the caller's own `class` and
  writes its classes in alphabetical order. Class order is not part of the
  contract: the parity harness sorts classes, so a raw-HTML diff that differs
  only in order is a pass.
- **Server rendering in a port's own tests:** Svelte's jsdom suite can render a
  block on the server only while it imports no other `.svelte` file. A block
  built from library components leaves server rendering to the parity SSR
  suite, or gets a node-environment test that loads it through Vite's
  `ssrLoadModule`.
- **Parity cases** go beside the library's in `tooling/parity`, with the same
  names as the React stories' variants, and an `rtl` scenario for any block with
  a direction.
- **Case data and slots.** A block's cases live in a shared, import-free list
  (`browser/fixtures/blockLayout.ts`, `blockMarketing.ts`) with framework-neutral
  data from blocks-core's shapes (`BlockLinkData`, `BlockFeatureItemData`,
  `BlockMetricItemData`, `BlockFooterColumnData`). A slot in a case is text, and
  every framework renders it as `<div class="parity-slot" data-slot="<name>">`;
  an absent slot passes nothing. The convention is spelled out at the top of
  `blockMarketing.ts`.

Each port has the same internals, so a new block reuses them rather than
writing its own:

| Concern                                                                                 | Svelte                                                   | Vue                                  | Angular                                                                  |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------ |
| A section header whose title carries the block's `aria-labelledby` id                   | `internal/BlockHeader.svelte`                            | `internal/BlockHeader.vue`           | `block-heading.ts` (`BlockHeading`)                                      |
| A `BlockLink` as the library Button (`link-neutral`, `aria-current`, `data-block-link`) | `internal/BlockLinkButton.svelte`                        | `internal/BlockLink.vue`             | `UioBlockLinkButton` (exported, for `ng-template[uioBlockLink]`)         |
| The Section's classes, tone and inner column on a block's own host                      | composes `Section`                                       | composes `Section`                   | `BlockSection` / `TitledBlockSection` base classes in `block-section.ts` |
| Per-item media                                                                          | `itemMedia` snippet, run for items whose `media` is set  | `#item-media` scoped slot, same rule | `ng-template[uio<Block>ItemMedia]`, same rule                            |
| A slot a component draws once per item or copy (Marquee, Carousel, Accordion `content`) | `internal/EachSnippet.svelte` binds one snippet per item | the scoped slot, rendered per copy   | `ng-template[uioBlockItemView]` per item (`block-item-view.ts`)          |
| A slot the block draws twice (HeaderNav's actions: the bar and the sheet's foot)        | the snippet, rendered twice                              | the slot, rendered twice             | an `ng-template`, since `ng-content` fills one place                     |

The header exists because each library's SectionHeader takes its title as a
plain string, so nothing can wrap it in the `<span id>` React's title gets. It
writes SectionHeader's `lg` markup out, and a test in each package renders the
library's SectionHeader beside it and fails on any difference but the span. A
`title` slot on the libraries' SectionHeader would let it compose instead.

The commerce blocks (ProductCard, ProductHeader, Cart, Checkout) share one
price and one rating: blocks-core's `product.ts` holds their recipes
(`blockProductPriceStyles`, `blockProductRatingStyles`), labels and logic,
`styles/product.css` their markup and CSS under `block-product__*`, and React
draws them from `internal/product.tsx` (`ProductPrice`, `ProductRating`). A
port writes those two internals once. A block picks the size of the type with
the recipe's `size`, and never restyles the pieces under a class of its own
name.

Angular specifics a later block meets: a static `title` on a host is a real
tooltip, so titled blocks bind `[attr.title]="null"`; a slot used in more than
one `@if` branch goes through an `ng-template`, because a repeated
`ng-content` selector fills only its first slot; and `aria-labelledby` is read
off the host in the host binding, so a bound `[attr.aria-label]` counts too.
