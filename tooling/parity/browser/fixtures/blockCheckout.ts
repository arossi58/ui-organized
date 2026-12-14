/**
 * The cases Checkout is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package.
 *
 * Text is passed as strings: `title`, `description`, `summaryTitle`,
 * `submitLabel`, each section's `title` and `description`, and each line's
 * `title` and `description` (blocks-core's `BlockCheckoutLineData`, as it is).
 * A router link is not in these cases: every framework overrides a link its
 * own way, so the ports' unit tests cover it. The block has one tone case, to
 * show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. Checkout has four:
 *    `actions` (beside the heading), `summaryNote` (in the order, between its
 *    lines and its sums), `terms` (under the last section) and `errorMessage`
 *    (the Alert's body, over the button).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - A section's `content` is a per-item rich field: a string in the section,
 *    rendered the same way with the name `item-content`:
 *    `<div class="parity-slot" data-slot="item-content">Card fields</div>`. A
 *    section is one of three kinds by which of `fields`, `choices` and
 *    `content` it has, and a port's per-section slot runs only for the
 *    sections that have `content`.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── One prop that is the fixture's, not the block's ─────────────────────────
 *
 *  - `respond` plays the caller. The fixture holds `status` in state, starting
 *    from the case's `status` (or `idle`), and sets it to `respond` when the
 *    block calls `onCheckoutSubmit`, in the same tick. Without `respond` the
 *    fixture passes `status` straight through and ignores submissions.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Each field is the library's Input, TextArea (`resize="vertical"`) or Select,
 * as in Contact, given `label`, `helperText` (the field's `description`),
 * `error`, `required`, `name`, `placeholder` and `autoComplete`, and never
 * disabled. A choice section is the library's RadioCardGroup with the
 * section's `name`, no label of its own (its fieldset's legend names it), and
 * each option's label built by blocks-core's `checkoutChoiceLabel`. Values,
 * validation and the submission are blocks-core's (`checkoutInitialValues`,
 * `validateCheckout`, `firstInvalidCheckoutField`, `checkoutSubmission`), and
 * the merge with the caller's `errors` is Contact's (`mergeContactErrors`).
 * After a submit with errors focus is on the first invalid control: a field's
 * `.field__control`, a Select's `.select-field__trigger`, or a choice
 * section's first enabled radio. `status` moves nothing: `submitting` loads
 * the button and `error` shows the Alert, with the values kept.
 */
import type {
  BlockCheckoutLayout,
  BlockCheckoutLineData,
  BlockCheckoutMessagesData,
  BlockCheckoutSectionData,
  BlockCheckoutStatus,
  BlockOrderSummaryData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A section as a case holds it: `content` is the `item-content` slot's text. */
export type CheckoutCaseSection = BlockCheckoutSectionData & { content?: string };

/** Slots: `actions`, `summaryNote`, `terms`, `errorMessage`. `respond` is the fixture's: see above. */
export type CheckoutCaseProps = {
  layout?: BlockCheckoutLayout;
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  sections: CheckoutCaseSection[];
  values?: Record<string, string>;
  defaultValues?: Record<string, string>;
  errors?: Record<string, string>;
  messages?: BlockCheckoutMessagesData;
  lines?: BlockCheckoutLineData[];
  summary: BlockOrderSummaryData;
  summaryTitle: string;
  submitLabel: string;
  status?: BlockCheckoutStatus;
  lineQuantityLabel?: string;
  choiceLabel?: string;
  compareAtLabel?: string;
  priceLabel?: string;
  tone?: BlockTone;
  "aria-label"?: string;
  slots?: ParitySlots;
  respond?: "submitting" | "error";
};

const CONTACT: CheckoutCaseSection = {
  id: "contact",
  title: "Contact",
  description: "We send your receipt here.",
  fields: [{ name: "email", label: "Email", type: "email", required: true, autoComplete: "email" }],
};

const ADDRESS: CheckoutCaseSection = {
  id: "address",
  title: "Shipping address",
  fields: [
    {
      name: "given",
      label: "First name",
      required: true,
      width: "half",
      autoComplete: "shipping given-name",
    },
    {
      name: "family",
      label: "Last name",
      required: true,
      width: "half",
      autoComplete: "shipping family-name",
    },
    { name: "line1", label: "Address", required: true, autoComplete: "shipping address-line1" },
    {
      name: "country",
      label: "Country",
      type: "select",
      required: true,
      defaultValue: "us",
      autoComplete: "shipping country",
      options: [
        { value: "us", label: "United States" },
        { value: "ca", label: "Canada" },
      ],
    },
    {
      name: "notes",
      label: "Delivery notes",
      type: "textarea",
      description: "A gate code, or where to leave it.",
    },
  ],
};

/** A price, none, and one that can't be chosen. */
const DELIVERY: CheckoutCaseSection = {
  id: "delivery",
  title: "Delivery",
  name: "delivery",
  required: true,
  choices: [
    { value: "standard", label: "Standard", description: "3 to 5 working days", price: "Free" },
    { value: "express", label: "Express", description: "Next working day", price: "$9.00" },
    { value: "collect", label: "Collect from the studio" },
    { value: "drone", label: "By drone", price: "$40.00", disabled: true },
  ],
};

const PAYMENT: CheckoutCaseSection = { id: "payment", title: "Payment", content: "Card fields" };

export const CHECKOUT_SECTIONS: CheckoutCaseSection[] = [CONTACT, ADDRESS, DELIVERY, PAYMENT];

/** Everything filled in, so one press of the button submits. */
const FILLED: Record<string, string> = {
  email: "rowan@example.com",
  given: "Rowan",
  family: "Hale",
  line1: "14 Larch Lane",
  delivery: "express",
};

const image = (name: string) => ({
  src: `https://example.com/${name}.png`,
  alt: "",
  width: 240,
  height: 240,
});

export const CHECKOUT_LINES: BlockCheckoutLineData[] = [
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
  // No total: the money column holds the price, old price and all.
  {
    id: "coast",
    title: "Coast print",
    image: { ...image("coast"), alt: "A print of a coast" },
    price: { amount: "$68.00", compareAt: "$80.00" },
    quantity: 1,
  },
  { id: "dusk", title: "Dusk postcard set", price: { amount: "$12.00" }, quantity: 1 },
];

export const CHECKOUT_SUMMARY: BlockOrderSummaryData = {
  rows: [
    { label: "Subtotal", value: "$128.00" },
    { label: "Shipping", value: "$9.00", detail: "Express, next working day" },
  ],
  total: { label: "Total", value: "$137.00" },
};

const ORDER = {
  summary: CHECKOUT_SUMMARY,
  summaryTitle: "Order summary",
  submitLabel: "Pay $137.00",
} satisfies Partial<CheckoutCaseProps>;

const BASE = {
  title: "Checkout",
  sections: CHECKOUT_SECTIONS,
  lines: CHECKOUT_LINES,
  ...ORDER,
} satisfies CheckoutCaseProps;

/** One short section, for the cases that are about something else. */
const BRIEF = { title: "Checkout", sections: [CONTACT], ...ORDER } satisfies CheckoutCaseProps;

export const CHECKOUT_CASES: BlockCase<CheckoutCaseProps>[] = [
  { name: "default", props: BASE },
  { name: "layout/stacked", props: { ...BASE, layout: "stacked" } },
  {
    name: "heading",
    props: { ...BRIEF, eyebrow: "Step 2 of 2", description: "Nearly there." },
  },
  // No title: no SectionHeader, the section is unnamed, and the order's title is h1.
  { name: "no title", props: { ...BRIEF, title: undefined } },
  { name: "no title, aria-label", props: { ...BRIEF, title: undefined, "aria-label": "Checkout" } },
  { name: "aria-label", props: { ...BRIEF, "aria-label": "Pay for your order" } },
  { name: "headingLevel/2", props: { ...BRIEF, headingLevel: 2 } },
  // The order's title stops at h6.
  { name: "headingLevel/6", props: { ...BRIEF, headingLevel: 6 } },
  { name: "no lines", props: BRIEF },
  { name: "lines, empty", props: { ...BRIEF, lines: [] } },
  {
    name: "summary, total only",
    props: { ...BRIEF, summary: { total: { label: "Total", value: "$137.00" } } },
  },
  { name: "no sections", props: { ...BRIEF, sections: [] } },
  { name: "choices alone", props: { ...BRIEF, sections: [DELIVERY] } },
  { name: "content alone", props: { ...BRIEF, sections: [PAYMENT] } },
  // Not required, and named for the submission all the same.
  {
    name: "choices, not required",
    props: { ...BRIEF, sections: [{ ...DELIVERY, required: undefined }] },
  },
  // A field named twice is drawn once, in the first section that has it.
  {
    name: "a name used twice",
    props: {
      ...BRIEF,
      sections: [CONTACT, { id: "again", title: "Again", fields: CONTACT.fields }],
    },
  },
  { name: "defaultValues", props: { ...BASE, defaultValues: FILLED } },
  // Controlled. A value the list lacks checks nothing; one that can't be chosen
  // is still shown as the value it is, and fails the check on submit.
  { name: "values", props: { ...BASE, values: { ...FILLED, country: "ca" } } },
  {
    name: "values, unknown choice",
    props: { ...BRIEF, sections: [DELIVERY], values: { delivery: "pigeon" } },
  },
  {
    name: "defaultValues, disabled choice",
    props: { ...BRIEF, sections: [DELIVERY], defaultValues: { delivery: "drone" } },
  },
  {
    name: "errors",
    props: {
      ...BASE,
      errors: {
        email: "We could not reach that address.",
        delivery: "Express is not offered there.",
        unknown: "Not a field.",
      },
    },
  },
  { name: "status/submitting", props: { ...BASE, defaultValues: FILLED, status: "submitting" } },
  {
    name: "status/error",
    props: {
      ...BASE,
      defaultValues: FILLED,
      status: "error",
      slots: { errorMessage: "Your payment did not go through." },
    },
  },
  // No message: no Alert at all.
  { name: "status/error, no message", props: { ...BRIEF, status: "error" } },
  // A message shows for `error` alone.
  {
    name: "status/idle, message ignored",
    props: { ...BRIEF, slots: { errorMessage: "Your payment did not go through." } },
  },
  {
    name: "slots",
    props: {
      ...BASE,
      slots: {
        actions: "Back to cart",
        summaryNote: "Gift wrap is free on this order.",
        terms: "By paying you agree to the terms of sale.",
      },
    },
  },
  {
    name: "labels",
    props: {
      ...BASE,
      lineQuantityLabel: "{count} of these",
      choiceLabel: "{label} ({price})",
      compareAtLabel: "Before: {price}",
      priceLabel: "Today: {price}",
    },
  },
  { name: "tone/inverse", props: { ...BASE, tone: "inverse", defaultValues: FILLED } },
];

/** Props for the scenarios that submit, which only a browser can. */
export const CHECKOUT_SENDS = {
  /** Valid from the start: the fixture answers `submitting`. */
  submitting: { ...BASE, defaultValues: FILLED, respond: "submitting" },
  error: {
    ...BASE,
    defaultValues: FILLED,
    slots: { errorMessage: "Your payment did not go through." },
    respond: "error",
  },
  /** Every field filled and no delivery chosen: focus goes to the first radio. */
  choiceFirst: { ...BASE, defaultValues: { ...FILLED, delivery: "" } },
  /** The first invalid field is a Select: focus goes to its trigger. */
  selectFirst: {
    ...BRIEF,
    sections: [
      {
        id: "address",
        title: "Address",
        fields: [
          {
            name: "country",
            label: "Country",
            type: "select",
            required: true,
            placeholder: "Choose a country",
            options: [
              { value: "us", label: "United States" },
              { value: "ca", label: "Canada" },
            ],
          },
          { name: "line1", label: "Address", required: true },
        ],
      },
    ],
  },
  messages: {
    ...BASE,
    messages: {
      required: "Fill this in.",
      email: "That is not an address.",
      choice: "Pick one.",
    },
  },
} satisfies Record<string, CheckoutCaseProps>;
