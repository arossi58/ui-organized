/**
 * The cases StatusPage is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `eyebrow`, `title`, `description` and `code` are
 * text props in the ports. The actions are blocks-core's
 * `BlockStatusPageActionData` with an `href`, and the icon a name, `check` or
 * `info`: the names every framework's stub icon set registers. Without one,
 * the status's own system glyph is drawn, which the stub set also has. A
 * router link is not in these cases (see `blockMarketing.ts`). `as` stands
 * for React's `render`, as in `blockLayout.ts`.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. StatusPage has two: `media` (beside the text, `split` only)
 * and `children` (under the actions).
 */
import type {
  BlockAlign,
  BlockPadding,
  BlockStatusPageActionData,
  BlockStatusPageLayout,
  BlockStatusPageStatus,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slots: `media` (`split` only), `children`. */
export type StatusPageCaseProps = {
  status?: BlockStatusPageStatus;
  layout?: BlockStatusPageLayout;
  align?: BlockAlign;
  icon?: string;
  code?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: BlockStatusPageActionData[];
  headingLevel?: HeadingLevel;
  tone?: BlockTone;
  padding?: BlockPadding;
  width?: BlockWidth;
  as?: string;
  role?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
};

const TEXT = {
  title: "Page not found",
  description: "The page has moved, or never existed.",
};

const HOME: BlockStatusPageActionData = { label: "Back to home", href: "#home" };
const DOCS: BlockStatusPageActionData = { label: "Read the docs", href: "#docs" };
const SUPPORT: BlockStatusPageActionData = { label: "Contact support", href: "#support" };

export const STATUS_PAGE_CASES: BlockCase<StatusPageCaseProps>[] = [
  // An h1, padding lg, centred, the search glyph in a neutral FeaturedIcon.
  { name: "default", props: { title: TEXT.title } },
  { name: "description", props: TEXT },
  { name: "code", props: { ...TEXT, code: "404" } },
  // The first primary, the rest secondary.
  { name: "actions", props: { ...TEXT, code: "404", actions: [HOME, DOCS, SUPPORT] } },
  {
    name: "actions, intents",
    props: {
      ...TEXT,
      actions: [
        { ...HOME, intent: "secondary" },
        { ...DOCS, intent: "ghost" },
      ],
    },
  },
  { name: "actions, empty", props: { ...TEXT, actions: [] } },
  // `role="alert"`, the error colour.
  {
    name: "status/error",
    props: {
      status: "error",
      code: "500",
      title: "Something went wrong",
      description: "Nothing you entered was lost.",
      actions: [{ label: "Try again", href: "#retry" }, SUPPORT],
      slots: { children: "Request req_8f2c41" },
    },
  },
  // `role="status"`.
  {
    name: "status/success",
    props: {
      status: "success",
      eyebrow: "Order 1042",
      title: "Your order is placed",
      description: "We sent a receipt to your inbox.",
      actions: [{ label: "View order", href: "#order" }],
    },
  },
  {
    name: "status/maintenance",
    props: { status: "maintenance", title: "Back in a few minutes" },
  },
  // Its own icon, in the status's colour.
  { name: "icon", props: { ...TEXT, status: "error", icon: "info" } },
  // The status's role wins over a caller's; without one, the caller's stands.
  { name: "role, status has none", props: { ...TEXT, role: "main" } },
  { name: "role, status has one", props: { ...TEXT, status: "error", role: "main" } },
  { name: "align/start", props: { ...TEXT, code: "404", align: "start", actions: [HOME] } },
  {
    name: "layout/split",
    props: {
      ...TEXT,
      layout: "split",
      status: "maintenance",
      actions: [HOME],
      slots: { media: "Illustration", children: "Search field" },
    },
  },
  // Split without media: the text alone, still at the start edge.
  { name: "layout/split, no media", props: { ...TEXT, layout: "split" } },
  { name: "layout/split, align/center", props: { ...TEXT, layout: "split", align: "center" } },
  // `media` is the split layout's alone.
  { name: "centered ignores media", props: { ...TEXT, slots: { media: "Illustration" } } },
  { name: "children", props: { ...TEXT, slots: { children: "Search field" } } },
  { name: "headingLevel/2", props: { ...TEXT, headingLevel: 2 } },
  { name: "aria-label", props: { ...TEXT, "aria-label": "Result" } },
  // `data-tone="inverse"` on the root.
  { name: "tone/inverse", props: { ...TEXT, tone: "inverse", actions: [HOME, DOCS] } },
  { name: "padding and width", props: { ...TEXT, padding: "sm", width: "md" } },
  { name: "as/main", props: { ...TEXT, as: "main" } },
];
