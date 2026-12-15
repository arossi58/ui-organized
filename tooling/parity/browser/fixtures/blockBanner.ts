/**
 * The cases Banner is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `message` and `title` are text props in the
 * ports. The action is blocks-core's `BlockLinkData` with an `href`, and the
 * icon a name, `check` or `info`: the names every framework's stub icon set
 * registers. A router link is not in these cases (see `blockMarketing.ts`).
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. Banner has no slots: every case leaves `slots` out.
 *
 * ── The countdown ───────────────────────────────────────────────────────────
 *
 * The countdown reads the clock only once mounted. A static render (the SSR
 * gate) holds its place with a Timer at zero, never started, in
 * `.block-banner__placeholder`; a mounted one runs a Timer from the time left.
 * So a countdown ending in the far future is deterministic on the server, and
 * in the browser only once the Timer's area (its digits, and an `aria-label`
 * that changes every second) is excluded. One already over renders a
 * placeholder on the server and nothing at all once mounted.
 */
import type {
  BlockBannerCountdownData,
  BlockBannerVariant,
  BlockLinkData,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** No slots. `tone` takes `brand` on top of a section's four. */
export type BannerCaseProps = {
  variant?: BlockBannerVariant;
  tone?: "default" | "subtle" | "inverse" | "none" | "brand";
  title?: string;
  message: string;
  icon?: string;
  action?: BlockLinkData;
  dismissible?: boolean;
  dismissLabel?: string;
  countdown?: BlockBannerCountdownData;
  width?: BlockWidth;
  headingLevel?: HeadingLevel;
  regionLabel?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
};

const MESSAGE = "Charts now ship in every library.";
const ACTION: BlockLinkData = { label: "See what's new", href: "#whats-new" };

/** Far enough off that it never ends during a run. */
export const FAR_FUTURE = "2999-01-01T00:00:00Z";

export const BANNER_CASES: BlockCase<BannerCaseProps>[] = [
  { name: "default", props: { message: MESSAGE } },
  { name: "title", props: { title: "New:", message: MESSAGE } },
  {
    name: "icon, action, dismissible",
    props: { icon: "info", title: "New:", message: MESSAGE, action: ACTION, dismissible: true },
  },
  { name: "dismiss label", props: { message: MESSAGE, dismissible: true, dismissLabel: "Close" } },
  { name: "region label", props: { message: MESSAGE, regionLabel: "Release news" } },
  // A caller's name wins over `regionLabel`.
  { name: "aria-label", props: { message: MESSAGE, "aria-label": "Release" } },
  { name: "tone/subtle", props: { tone: "subtle", message: MESSAGE, action: ACTION } },
  // `data-tone="inverse"` on the root.
  { name: "tone/inverse", props: { tone: "inverse", message: MESSAGE, action: ACTION } },
  // A class only: the brand fill sets no `data-tone`.
  {
    name: "tone/brand",
    props: { tone: "brand", icon: "check", message: MESSAGE, action: ACTION, dismissible: true },
  },
  { name: "tone/none", props: { tone: "none", message: MESSAGE } },
  {
    name: "floating",
    props: {
      variant: "floating",
      icon: "info",
      message: MESSAGE,
      action: ACTION,
      dismissible: true,
    },
  },
  // A heading over the message, a FeaturedIcon, and the Container's classes.
  {
    name: "card",
    props: {
      variant: "card",
      icon: "info",
      title: "Office hours",
      message: "Bring a question and leave with an answer.",
      action: { label: "Save a seat", href: "#seat" },
    },
  },
  {
    name: "card, width and heading level",
    props: {
      variant: "card",
      width: "md",
      headingLevel: 3,
      title: "Office hours",
      message: "Bring a question and leave with an answer.",
      dismissible: true,
    },
  },
  // `width` and `headingLevel` are the card's alone.
  {
    name: "bar ignores width and heading level",
    props: { width: "md", headingLevel: 3, title: "New:", message: MESSAGE },
  },
  // Server: a hidden Timer at zero. Mounted: a running Timer, its area excluded.
  {
    name: "countdown",
    props: { tone: "brand", message: "Early access closes in", countdown: { to: FAR_FUTURE } },
  },
  {
    name: "countdown, parts, card",
    props: {
      variant: "card",
      title: "Office hours",
      message: "Seats close in",
      countdown: { to: FAR_FUTURE, parts: ["hours", "minutes"] },
    },
  },
  // Already over. Server: the placeholder. Mounted: no countdown at all.
  {
    name: "countdown, ended",
    props: { message: "Early access has closed.", countdown: { to: 0 } },
  },
];
