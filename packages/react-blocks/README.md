# @ui-organized/react-blocks

React blocks for the ui-organized design system, marketing and app sections built from its
components through [`@ui-organized/blocks-core`](../blocks-core):

- **`Section`**: a full-width band with a surface (`tone`), vertical padding and
  a centred column.
- **`Container`**: the centred column on its own.
- **`Grid`**: one to four equal columns that step down as the space narrows.
- **`SplitSection`**: a heading and its content beside a picture, video or
  component, side by side on a wide page and stacked, text first, on a narrow
  one.
- **`Hero`**: the top of a page, with a badge, a title that grows with the
  section, a lead, the main actions and media, centred or beside the text.
- **`FeatureGrid`**: a heading over a grid of features, as plain text with
  icons, as cards, or as a bento of cards that span columns and rows.
- **`Pricing`**: a card per plan, with its price, what it includes and a
  button, and a switch between billing periods when there is more than one.
  Amounts arrive formatted: the block only picks which one each plan shows.
- **`Metrics`**: a heading over a row of figures, each a `Stat` with its
  label, value and change, as plain text or as cards, and centred if you like.
- **`CallToAction`**: a band that asks the reader to do one thing, with a
  heading over its actions or a sign-up form, or beside them on a wide page,
  on the section or in a panel of its own.
- **`FAQ`**: a heading over a list of questions, each opening on its answer,
  centred over the questions or beside them on a wide page. Each question is a
  level 3 heading holding its button.
- **`LogoCloud`**: a row of logos under or beside a line that says who they
  are, in a grid or scrolling through a Marquee. Each logo is a picture named
  by its `name`, and in the grid it can be a link.
- **`Testimonials`**: what customers say, each quote a figure captioned by who
  said it, with their rating in stars and in words. In cards, a slide at a
  time, scrolling in a row with a button to pause it, or one quote set large.
- **`ComparisonTable`**: a table of what each plan includes, a column a plan
  and a row a feature, in named groups. A check or a dash is read as words,
  one plan's column can be tinted, and when the plans don't fit the table
  scrolls sideways with the features held at the start.
- **`Prose`**: type for rich text, such as an article from Markdown or a CMS:
  its headings, paragraphs, lists, quotes, code, rules, tables and figures,
  in body-medium (`md`) or body-large (`lg`). Not a section, so it goes inside
  one; a component placed among the text keeps its own look.
- **`Footer`**: the foot of a page, with the brand, columns of links under
  headings (or one row of them), a slot for a newsletter form, and a legal row.
- **`HeaderNav`**: the bar across the top of a page, with the brand, the site's
  links and the actions. Where it has room the links are a navigation menu of
  links and panels; where it hasn't, they fold with the actions behind a menu
  button into a sheet.

And 42 more, each one component with options (`variant`, `layout`, `columns`)
rather than numbered copies:

- **Marketing:** `FeatureTabs`, `Team`, `Timeline`, `Gallery`, `Banner`,
  `Awards`, `Integrations`, `Contact` (and `ContactDialog`), `Locations`,
  `Wizard`, `CookieConsent`, `StatusPage` and `Reviews`.
- **Content:** `CollectionHeader`, `DetailHeader`, `BlogPosts`, `Portfolio`,
  `Careers`, `Events`, `Changelog`, `LinkPage` and `PageLoader`.
- **Commerce:** `ProductCard`, `ProductGrid`, `ProductHeader`,
  `CategoryFilters`, `Cart` and `Checkout`, which holds your payment provider's
  form as one of its sections and never draws card fields of its own.
- **App:** `AuthForm`, `SettingsSection`, `BillingOverview`, `ProfileHeader`,
  `ResourcePage`, `DashboardPanel`, `ServiceStatus`, `ActivityFeed`,
  `CommentThread`, `ChatPanel`, `KanbanBoard`, `TodoList`, `EventCalendar` and
  `OnboardingChecklist`.

State is the caller's: each block takes its data as props and reports changes
through callbacks (`onCardMove`, `onFiltersChange`), and routing, auth,
persistence and payments stay in your app. Every block has a page, with its
props and examples, at [uiorganized.com/docs](https://uiorganized.com/docs).

They all lay out against their container, not the window, so a section in a
narrow frame takes its narrow layout.

## Install

```bash
pnpm add @ui-organized/react-blocks @ui-organized/react @ui-organized/tokens
```

`@ui-organized/react` is a **peer**, not a dependency, as with the data table.

```ts
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-blocks/styles";
```

## Use

```tsx
import { Button, Card, CardBody, SectionHeader } from "@ui-organized/react";
import { Grid, Section } from "@ui-organized/react-blocks";

<Section aria-labelledby="features-title">
  <SectionHeader
    size="lg"
    eyebrow="Features"
    title={<span id="features-title">Everything in one place</span>}
  />
  <Grid columns={3} render={<ul />}>
    <li>
      <Card>
        <CardBody>Tokens</CardBody>
      </Card>
    </li>
    <li>
      <Card>
        <CardBody>Components</CardBody>
      </Card>
    </li>
    <li>
      <Card>
        <CardBody>Themes</CardBody>
      </Card>
    </li>
  </Grid>
</Section>;

<Section tone="inverse" aria-label="Get started">
  <SectionHeader title="Start today" actions={<Button>Get started</Button>} />
</Section>;
```

- `tone="inverse"` gives the section the page's other mode, components included.
  It needs a theme exported with inverse rules: the tokens' own stylesheet has
  them, and `uiorg theme` warns about a theme bundle whose `theme.css` doesn't.
- `render` swaps the host element (`<footer />`, `<ul />`) and keeps its props.
- A section is a landmark only when named, so give it `aria-labelledby` or
  `aria-label`.

The docs site has a page per block. BLOCKS.md in the repository explains how
they are built.

## Server Components (Next.js)

Every JavaScript file in this package starts with `"use client"`, so a React
Server Component, such as a page in the Next.js App Router, can render the
blocks directly. Props have to be serializable there (data, strings and JSX,
not functions such as `onClick`), and only the blocks themselves work: in a
Server Component `kanbanMove` and `worstServiceState` throw when called, and
`BLOCK_BREAKPOINTS` and `BLOCK_WIDTHS` are client references, not their values.
Use those in a file that starts with `"use client"`, or import the constants
from `@ui-organized/blocks-core`, which has no directive (with pnpm, add it to
your dependencies first). See
[Server Components in `@ui-organized/react`](../react#server-components-nextjs)
for the rest.

## Token contract

`token-contract.json` ships with this package, at
`@ui-organized/react-blocks/token-contract.json`: every CSS custom property the
block stylesheets read and don't define, generated from them, so it matches the
version you install. A theme must define everything under `tokens`. `optional`
lists the tokens a theme may also define, each with the one a block draws in its
place, and `hooks` the properties a page may set to adjust the blocks. The
components the blocks are built from read the tokens in
`@ui-organized/react/token-contract.json`.
