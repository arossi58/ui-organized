/**
 * The cases Cart is compared in, shared by the SSR spec (`src/cases`) and the
 * browser scenarios. Playwright loads the scenarios without Vite, so this file
 * imports types and nothing else: no `.svelte` or `.vue` file, and no value
 * from a package.
 *
 * Text is passed as strings: `title`, `description`, `checkoutLabel`,
 * `continueLabel`, and each line's `title` and `description` (blocks-core's
 * `BlockCartLineData`, as it is). A router link is not in these cases: every
 * framework overrides a link its own way, so the ports' unit tests cover it.
 * The block has one tone case, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. Cart has four: `actions`
 *    (beside the heading, `page` only), `note` (over the sums), `footer` (under
 *    the buttons) and `empty` (what shows in place of the lines when there are
 *    none).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing. `empty` is required in React, so there the fixture passes `null`
 *    for it: the block renders `div.block-cart__empty` with nothing inside.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── Two props that are the fixture's, not the block's ───────────────────────
 *
 *  - `trigger` (`drawer` only) is the trigger's text. Each fixture passes its
 *    own library's `Button` with `intent="secondary"` and this text as the
 *    block's trigger, wired the way that library's Sheet trigger is.
 *  - `held: true` plays the caller. The fixture holds `lines` and `statusLabel`
 *    in state, starting from the case's. On `onLineQuantityChange(id, quantity)`
 *    it sets that line's `quantity` and sets `statusLabel` to
 *    `"<id>: <quantity>"`. On `onLineRemove(id)` it drops that line and sets
 *    `statusLabel` to `"<id> removed"`. Both in the same tick, and nothing
 *    else changes: the money is text, and the fixture does no sums. Without
 *    `held` the fixture passes `lines` straight through and ignores both.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * `variant` defaults to `drawer`, so every `page` case says so. A line's
 * quantity is the library's NumberField (`size="sm"`, `min` 1, `max` the
 * line's `maxQuantity` or 99) with `quantityLabel` as its label, and its remove
 * button the library's Button (`intent="ghost"`, `size="sm"`, the system trash
 * glyph) named by `removeLabel`. The field keeps a draft of its own: a value
 * that is not a whole number from 1 to the most is shown and not reported, and
 * goes back to the line's quantity when focus leaves `div.block-cart__quantity`.
 * After a removal focus is on the next line's remove button, the one before
 * when the last line went, and `div.block-cart__empty` (or the first focusable
 * thing in it) when none are left. The drawer is the library's Sheet
 * (`side="end"`, `size="md"`); its popup is rendered only while open.
 */
import type {
  BlockCartLineData,
  BlockCartVariant,
  BlockOrderSummaryData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slots: `actions`, `note`, `footer`, `empty`. `trigger` and `held` are the fixture's: see above. */
export type CartCaseProps = {
  variant?: BlockCartVariant;
  eyebrow?: string;
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  lines: BlockCartLineData[];
  summary?: BlockOrderSummaryData;
  checkoutLabel: string;
  checkoutHref?: string;
  checkingOut?: boolean;
  continueLabel?: string;
  continueHref?: string;
  quantityLabel?: string;
  removeLabel?: string;
  compareAtLabel?: string;
  priceLabel?: string;
  statusLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  tone?: BlockTone;
  "aria-label"?: string;
  slots?: ParitySlots;
  trigger?: string;
  held?: true;
};

const image = (name: string) => ({
  src: `https://example.com/${name}.png`,
  alt: "",
  width: 240,
  height: 240,
});

/** One of everything a line can carry, then less and less. */
export const CART_LINES: BlockCartLineData[] = [
  {
    id: "meadow",
    title: "Meadow print",
    href: "/prints/meadow",
    description: "A3, unframed",
    image: image("meadow"),
    price: { amount: "$24.00", compareAt: "$30.00", note: "each" },
    quantity: 2,
    total: "$48.00",
    note: "Ships in 3 days",
  },
  {
    id: "coast",
    title: "Coast print",
    description: "A2, oak frame",
    image: { ...image("coast"), alt: "A print of a coast" },
    price: { amount: "$68.00" },
    quantity: 1,
    maxQuantity: 3,
    total: "$68.00",
  },
  { id: "dusk", title: "Dusk postcard set", price: { amount: "$12.00" }, quantity: 1 },
];

/** No totals: the money column holds each price, and there is no unit price. */
const UNIT_LINES: BlockCartLineData[] = CART_LINES.map(({ total: _total, ...line }) => line);

export const CART_SUMMARY: BlockOrderSummaryData = {
  rows: [
    { label: "Subtotal", value: "$128.00" },
    { label: "Shipping", value: "Free", detail: "Standard, 3 to 5 days" },
  ],
  total: { label: "Total", value: "$128.00" },
};

const PAGE = {
  variant: "page",
  title: "Your cart",
  lines: CART_LINES,
  summary: CART_SUMMARY,
  checkoutLabel: "Checkout",
} satisfies CartCaseProps;

const DRAWER = {
  title: "Your cart",
  description: "Three items",
  lines: CART_LINES,
  summary: CART_SUMMARY,
  checkoutLabel: "Checkout",
  continueLabel: "Keep shopping",
  trigger: "Open cart",
} satisfies CartCaseProps;

export const CART_CASES: BlockCase<CartCaseProps>[] = [
  { name: "default", props: PAGE },
  {
    name: "heading",
    props: { ...PAGE, eyebrow: "Step 1 of 2", description: "Three items" },
  },
  { name: "unit prices", props: { ...PAGE, lines: UNIT_LINES } },
  { name: "no summary", props: { ...PAGE, summary: undefined } },
  // A total and no rows over it.
  {
    name: "summary, total only",
    props: { ...PAGE, summary: { total: { label: "Total", value: "$128.00" } } },
  },
  { name: "one line", props: { ...PAGE, lines: [CART_LINES[2]!] } },
  // At its most the increment stepper is disabled; a fraction is rounded down, and 0 is 1.
  {
    name: "maxQuantity",
    props: {
      ...PAGE,
      lines: [
        { ...CART_LINES[1]!, quantity: 3 },
        { ...CART_LINES[2]!, maxQuantity: 2.9, quantity: 2 },
        { ...CART_LINES[0]!, maxQuantity: 0, quantity: 1 },
      ],
    },
  },
  {
    name: "links",
    props: {
      ...PAGE,
      checkoutHref: "/checkout",
      continueLabel: "Keep shopping",
      continueHref: "/prints",
    },
  },
  { name: "continue button", props: { ...PAGE, continueLabel: "Keep shopping" } },
  // An href without a label is no button.
  { name: "continueHref alone", props: { ...PAGE, continueHref: "/prints" } },
  { name: "checkingOut", props: { ...PAGE, checkingOut: true, continueLabel: "Keep shopping" } },
  { name: "checkingOut, link", props: { ...PAGE, checkingOut: true, checkoutHref: "/checkout" } },
  {
    name: "labels",
    props: {
      ...PAGE,
      quantityLabel: "How many: {title}",
      removeLabel: "Take out {title}",
      compareAtLabel: "Before: {price}",
      priceLabel: "Today: {price}",
    },
  },
  // A template without its placeholder is the whole name, for every line alike.
  {
    name: "labels, no placeholder",
    props: { ...PAGE, lines: UNIT_LINES, quantityLabel: "Quantity", removeLabel: "Remove" },
  },
  { name: "statusLabel", props: { ...PAGE, statusLabel: "Meadow print removed" } },
  {
    name: "slots",
    props: {
      ...PAGE,
      slots: {
        actions: "Save for later",
        note: "Spend $100 for free shipping.",
        footer: "Free returns within 30 days.",
        empty: "Your cart is empty",
      },
    },
  },
  { name: "empty", props: { ...PAGE, lines: [], slots: { empty: "Your cart is empty" } } },
  // No lines: no sums, no buttons, no note and no footer either.
  {
    name: "empty, everything else given",
    props: {
      ...PAGE,
      lines: [],
      continueLabel: "Keep shopping",
      statusLabel: "Dusk postcard set removed",
      slots: { empty: "Your cart is empty", note: "A note", footer: "A footer" },
    },
  },
  { name: "empty, no slot", props: { ...PAGE, lines: [] } },
  { name: "headingLevel/3", props: { ...PAGE, headingLevel: 3 } },
  // Line titles stop at h6.
  { name: "headingLevel/6", props: { ...PAGE, headingLevel: 6 } },
  { name: "aria-label", props: { ...PAGE, "aria-label": "Shopping cart" } },
  { name: "tone/inverse", props: { ...PAGE, tone: "inverse" } },
  // The drawer, closed: its trigger and nothing else.
  { name: "drawer: closed", props: DRAWER },
  // `variant` left out is the drawer; with no trigger it renders nothing at all.
  { name: "drawer: closed, no trigger", props: { ...DRAWER, trigger: undefined } },
  // What the page reads and the drawer ignores changes nothing while closed.
  {
    name: "drawer: closed, page props",
    props: { ...DRAWER, variant: "drawer", eyebrow: "Step 1", headingLevel: 4, tone: "inverse" },
  },
];

/** Props for the scenarios that change the cart, which only a browser can. */
export const CART_HELD = {
  page: { ...PAGE, slots: { empty: "Your cart is empty" }, held: true },
  /** Not held: the caller ignores every change. */
  ignored: PAGE,
  oneLine: {
    ...PAGE,
    lines: [CART_LINES[2]!],
    slots: { empty: "Your cart is empty" },
    held: true,
  },
  drawer: {
    ...DRAWER,
    slots: {
      note: "Spend $100 for free shipping.",
      footer: "Free returns within 30 days.",
      empty: "Your cart is empty",
    },
    held: true,
  },
  /** Open from the start, with neither a trigger nor a description. */
  drawerOpen: {
    title: "Your cart",
    lines: UNIT_LINES,
    checkoutLabel: "Checkout",
    checkoutHref: "/checkout",
    defaultOpen: true,
  },
  drawerEmpty: {
    ...DRAWER,
    lines: [],
    slots: { empty: "Your cart is empty" },
  },
} satisfies Record<string, CartCaseProps>;
