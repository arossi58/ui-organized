/**
 * The cases BillingOverview is compared in, shared by the SSR spec
 * (`src/cases`) and the browser scenarios. Playwright loads the scenarios
 * without Vite, so this file imports types and nothing else: no `.svelte` or
 * `.vue` file, and no value from a package. `propsOf` comes from
 * `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `eyebrow`, `title`, `description`, the card
 * titles and every field of `plan`, `usage`, `paymentMethod` and `upcoming`
 * are text props in the ports. The payment method's icon is a name, `check`
 * or `info`: the names every framework's stub icon set registers. The check
 * beside a plan feature is the system glyph, which the stub set also has.
 * `as` stands for React's `render`, as in `blockLayout.ts`.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. BillingOverview has five: `actions` (the header's),
 * `notice`, `planActions`, `paymentActions` and `invoices`.
 */
import type {
  BlockBillingColumns,
  BlockBillingPlanData,
  BlockBillingRowData,
  BlockPadding,
  BlockPaymentMethodData,
  BlockTone,
  BlockUsageMeterData,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions`, `notice`, `planActions`, `paymentActions`, `invoices`. */
export type BillingOverviewCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  plan: BlockBillingPlanData;
  usage?: BlockUsageMeterData[];
  usageTitle?: string;
  paymentMethod?: BlockPaymentMethodData;
  paymentTitle?: string;
  upcoming?: {
    title: string;
    rows?: BlockBillingRowData[];
    total: BlockBillingRowData;
    note?: string;
  };
  invoicesTitle?: string;
  columns?: BlockBillingColumns;
  tone?: BlockTone;
  padding?: BlockPadding;
  width?: BlockWidth;
  as?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
};

const PLAN: BlockBillingPlanData = { name: "Team", price: "$48", period: "per month" };

const FULL_PLAN: BlockBillingPlanData = {
  ...PLAN,
  description: "Renews on 1 May 2026.",
  badge: "Active",
  badgeTone: "success",
  features: ["10 seats", "50 GB of storage", "Priority support"],
};

const USAGE: BlockUsageMeterData[] = [
  { label: "Seats", value: 8, max: 10, valueLabel: "8 of 10 seats" },
  {
    label: "Storage",
    value: 31,
    max: 50,
    valueLabel: "31 of 50 GB",
    description: "Resets on 1 May.",
  },
];

const CARD: BlockPaymentMethodData = { label: "Visa ending 4242", detail: "Expires 08/27" };

const UPCOMING = {
  title: "Next invoice",
  rows: [
    { label: "Team plan", value: "$48.00" },
    { label: "2 extra seats", value: "$16.00", note: "$8.00 each" },
  ],
  total: { label: "Due 1 May", value: "$64.00" },
  note: "Taken from the card above.",
};

const TITLE = { title: "Billing" };

export const BILLING_OVERVIEW_CASES: BlockCase<BillingOverviewCaseProps>[] = [
  // No title: named by aria-label, the plan's name at the block's own level (h2).
  // Nothing for the second column, so one column whatever `columns` says.
  { name: "default", props: { plan: PLAN, "aria-label": "Billing" } },
  // A title names the section, and every card heading moves a level down.
  { name: "title", props: { ...TITLE, plan: PLAN } },
  {
    name: "heading",
    props: {
      eyebrow: "Account",
      ...TITLE,
      description: "Your plan, usage and payments.",
      plan: PLAN,
      slots: { actions: "Contact sales" },
    },
  },
  { name: "headingLevel/3", props: { ...TITLE, headingLevel: 3, plan: PLAN } },
  // The deepest level a card heading goes is h6.
  { name: "headingLevel/6", props: { ...TITLE, headingLevel: 6, plan: PLAN } },
  { name: "plan, name only", props: { ...TITLE, plan: { name: "Free" } } },
  // A period without a price is not drawn.
  {
    name: "plan, period without price",
    props: { ...TITLE, plan: { name: "Free", period: "forever" } },
  },
  {
    name: "plan, full",
    props: { ...TITLE, plan: FULL_PLAN, slots: { planActions: "Change plan" } },
  },
  // A badge without a tone is neutral.
  { name: "plan, badge", props: { ...TITLE, plan: { ...PLAN, badge: "Trial" } } },
  {
    name: "plan, badge tones",
    props: { ...TITLE, plan: { ...PLAN, badge: "Past due", badgeTone: "error" } },
  },
  { name: "usage", props: { ...TITLE, plan: PLAN, usage: USAGE } },
  {
    name: "usage, title",
    props: { ...TITLE, plan: PLAN, usage: USAGE, usageTitle: "Usage this month" },
  },
  {
    // Without `max` (or with one that is not positive) a meter is its label and value alone.
    name: "usage, no allowance",
    props: {
      ...TITLE,
      plan: PLAN,
      usageTitle: "Usage",
      usage: [
        { label: "API calls", value: 18240, valueLabel: "18,240 this month" },
        { label: "Exports", value: 3, max: 0, valueLabel: "3 this month" },
      ],
    },
  },
  {
    // At or over the allowance: full, in the caution colour. Nothing used: empty.
    name: "usage, edges",
    props: {
      ...TITLE,
      plan: PLAN,
      usageTitle: "Usage",
      usage: [
        { id: "seats", label: "Seats", value: 12, max: 10, valueLabel: "12 of 10 seats" },
        { id: "storage", label: "Storage", value: 50, max: 50, valueLabel: "50 of 50 GB" },
        { id: "builds", label: "Builds", value: 0, max: 100, valueLabel: "0 of 100" },
        // A sliver used is never rounded down to empty, nor a sliver left up to full.
        { id: "low", label: "Bandwidth", value: 1, max: 1000, valueLabel: "1 of 1,000 GB" },
        { id: "high", label: "Minutes", value: 999, max: 1000, valueLabel: "999 of 1,000" },
      ],
    },
  },
  // An empty list is no card at all.
  { name: "usage, empty", props: { ...TITLE, plan: PLAN, usage: [], usageTitle: "Usage" } },
  // The second column: two columns by default from 45rem.
  { name: "payment", props: { ...TITLE, plan: PLAN, paymentMethod: CARD } },
  {
    name: "payment, full",
    props: {
      ...TITLE,
      plan: PLAN,
      paymentTitle: "Payment method",
      paymentMethod: { ...CARD, icon: "check", badge: "Expires soon", badgeTone: "caution" },
      slots: { paymentActions: "Update card" },
    },
  },
  {
    name: "payment, label only",
    props: { ...TITLE, plan: PLAN, paymentMethod: { label: "Invoice by email" } },
  },
  // Actions alone still make the card, such as "Add a card".
  {
    name: "payment, actions only",
    props: {
      ...TITLE,
      plan: PLAN,
      paymentTitle: "Payment method",
      slots: { paymentActions: "Add a card" },
    },
  },
  { name: "upcoming", props: { ...TITLE, plan: PLAN, upcoming: UPCOMING } },
  {
    name: "upcoming, total only",
    props: {
      ...TITLE,
      plan: PLAN,
      upcoming: { title: "Next invoice", total: { label: "Due 1 May", value: "$48.00" } },
    },
  },
  {
    name: "columns/1",
    props: { ...TITLE, plan: PLAN, paymentMethod: CARD, upcoming: UPCOMING, columns: 1 },
  },
  {
    name: "columns/2",
    props: { ...TITLE, plan: PLAN, paymentMethod: CARD, upcoming: UPCOMING, columns: 2 },
  },
  // Asked for two with nothing for the second: one.
  { name: "columns/2, no aside", props: { ...TITLE, plan: PLAN, usage: USAGE, columns: 2 } },
  {
    name: "notice",
    props: { ...TITLE, plan: PLAN, slots: { notice: "Your last payment failed." } },
  },
  { name: "invoices", props: { ...TITLE, plan: PLAN, slots: { invoices: "Invoice list" } } },
  {
    name: "invoices, title",
    props: { ...TITLE, plan: PLAN, invoicesTitle: "Invoices", slots: { invoices: "Invoice list" } },
  },
  // A title with nothing under it is not drawn.
  { name: "invoices, title alone", props: { ...TITLE, plan: PLAN, invoicesTitle: "Invoices" } },
  {
    name: "everything",
    props: {
      eyebrow: "Account",
      ...TITLE,
      description: "Your plan, usage and payments.",
      plan: FULL_PLAN,
      usage: USAGE,
      usageTitle: "Usage this month",
      paymentTitle: "Payment method",
      paymentMethod: { ...CARD, icon: "info", badge: "Default" },
      upcoming: UPCOMING,
      invoicesTitle: "Invoices",
      slots: {
        actions: "Contact sales",
        notice: "Your trial ends in 3 days.",
        planActions: "Change plan",
        paymentActions: "Update card",
        invoices: "Invoice list",
      },
    },
  },
  // A Section's own props. The defaults are padding none and width full.
  { name: "padding/lg", props: { ...TITLE, plan: PLAN, padding: "lg" } },
  { name: "width/md", props: { ...TITLE, plan: PLAN, width: "md" } },
  { name: "tone/subtle", props: { ...TITLE, plan: PLAN, paymentMethod: CARD, tone: "subtle" } },
  {
    name: "tone/inverse",
    props: { ...TITLE, plan: FULL_PLAN, usage: USAGE, paymentMethod: CARD, tone: "inverse" },
  },
  { name: "as/div", props: { ...TITLE, plan: PLAN, as: "div" } },
  // Named by aria-label beside a title: the title no longer names the section.
  {
    name: "aria-label and title",
    props: { ...TITLE, plan: PLAN, "aria-label": "Plan and payment" },
  },
];
