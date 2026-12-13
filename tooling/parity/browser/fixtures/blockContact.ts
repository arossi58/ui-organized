/**
 * The cases Contact and ContactDialog are compared in, shared by the SSR spec
 * (`src/cases`) and the browser scenarios. Playwright loads the scenarios
 * without Vite, so this file imports types and nothing else: no `.svelte` or
 * `.vue` file, and no value from a package.
 *
 * Text is passed as strings, and links as blocks-core's `BlockLinkData` with an
 * `href`. A router link is not in these cases: every framework overrides a link
 * its own way, so the ports' unit tests cover it. A block has one tone case at
 * most, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. Contact has six:
 *    `actions` (beside the heading), `media` (`split` only, under the methods),
 *    `captcha` (between the fields and the button), `note` (under the button),
 *    and `successMessage` and `errorMessage` (the Alerts' bodies). ContactDialog
 *    has the last four.
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * Everything else that is text is a string prop in every framework:
 * `submitLabel`, `successTitle`, `errorTitle`, and ContactDialog's `title` and
 * `description`.
 *
 * ── Three props that are the fixture's, not the block's ─────────────────────
 *
 *  - `dialog: true` renders `ContactDialog` with the rest of the props, not
 *    `Contact`. One spec holds both because they are one docs page and one
 *    slug, and share the form.
 *  - `trigger` (ContactDialog only) is the trigger's text. Each fixture passes
 *    its own library's `Button` with `intent="secondary"` and this text as the
 *    block's trigger, wired the way that library's Dialog trigger is.
 *  - `respond` plays the caller. The fixture holds `status` in state, starting
 *    from the case's `status` (or `idle`), and sets it to `respond` when the
 *    block calls `onContactSubmit`, in the same tick. Without `respond` the
 *    fixture passes `status` straight through and ignores submissions.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The topics are a SegmentedControl whose values are each option's position
 * ("0", "1", …), named by `topics.label`. Each field is the library's Input,
 * TextArea (`resize="vertical"`) or Select, given `label`, `helperText` (the
 * field's `description`), `error`, `required`, `name`, `placeholder` and
 * `disabled` (while `submitting`). Validation, the merge with the caller's
 * `errors`, and the submission are blocks-core's (`validateContact`,
 * `mergeContactErrors`, `contactSubmission`). After a submit with errors focus
 * is on the first invalid field's control (`.field__control`, or a Select's
 * `.select-field__trigger`). When `status` becomes `success` the form resets
 * and focus is on `div.block-contact__alert`.
 */
import type {
  BlockAlign,
  BlockContactFieldData,
  BlockContactLayout,
  BlockContactMessagesData,
  BlockContactMethodData,
  BlockContactStatus,
  BlockContactTopicsData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Slots: `actions`, `media`, `captcha`, `note`, `successMessage`,
 * `errorMessage`. `dialog`, `trigger` and `respond` are the fixture's: see
 * above.
 */
export type ContactCaseProps = {
  eyebrow?: string;
  /** Contact's section title, or ContactDialog's (where it is required). */
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  layout?: BlockContactLayout;
  align?: BlockAlign;
  fields: BlockContactFieldData[];
  topics?: BlockContactTopicsData;
  topic?: string;
  defaultTopic?: string;
  methods?: BlockContactMethodData[];
  submitLabel?: string;
  status?: BlockContactStatus;
  successTitle?: string;
  errorTitle?: string;
  errors?: Record<string, string>;
  messages?: BlockContactMessagesData;
  honeypot?: string;
  tone?: BlockTone;
  "aria-label"?: string;
  /** ContactDialog only. */
  open?: boolean;
  defaultOpen?: boolean;
  slots?: ParitySlots;
  dialog?: true;
  trigger?: string;
  respond?: "success" | "error";
};

export const CONTACT_FIELDS: BlockContactFieldData[] = [
  { name: "name", label: "Name", required: true, width: "half", autoComplete: "name" },
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
    width: "half",
    autoComplete: "email",
  },
  { name: "message", label: "Message", type: "textarea", required: true },
];

/** One of each control, with everything a field can carry. */
const EVERY_FIELD: BlockContactFieldData[] = [
  { name: "name", label: "Name", required: true, width: "half", defaultValue: "Rowan Hale" },
  { name: "email", label: "Email", type: "email", width: "half", placeholder: "you@example.com" },
  { name: "phone", label: "Phone", type: "tel", description: "Only if you want a call." },
  { name: "site", label: "Website", type: "url", autoComplete: "url" },
  {
    name: "size",
    label: "Team size",
    type: "select",
    required: true,
    placeholder: "Choose a size",
    description: "Roughly is fine.",
    options: [
      { value: "small", label: "1 to 20" },
      { value: "large", label: "More than 20" },
    ],
  },
  {
    name: "plan",
    label: "Plan",
    type: "select",
    defaultValue: "team",
    options: [
      { value: "solo", label: "Solo" },
      { value: "team", label: "Team" },
    ],
  },
  {
    name: "message",
    label: "Message",
    type: "textarea",
    required: true,
    placeholder: "How can we help?",
    description: "A few lines are plenty.",
    defaultValue: "Hello",
  },
];

/** Filled in and valid from the start, so one press of the button submits. */
const FILLED: BlockContactFieldData[] = [
  { name: "name", label: "Name", required: true, defaultValue: "Rowan Hale" },
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
    defaultValue: "rowan@example.com",
  },
  { name: "message", label: "Message", type: "textarea", defaultValue: "Hello" },
];

export const CONTACT_TOPICS: BlockContactTopicsData = {
  label: "What is this about?",
  options: [
    { value: "sales", label: "Sales" },
    { value: "support", label: "Support" },
    { value: "other", label: "Something else" },
  ],
};

// Icons are `check` and `info`: the names every stub icon set registers.
export const CONTACT_METHODS: BlockContactMethodData[] = [
  {
    id: "email",
    icon: "check",
    title: "Email",
    description: "We reply within one working day.",
    action: { label: "hello@example.com", href: "mailto:hello@example.com" },
  },
  {
    icon: "info",
    title: "Phone",
    description: "Weekdays, 9 to 5.",
    action: { label: "+1 555 0100", href: "tel:+15550100" },
  },
  // Neither an icon, a description nor a link: a title alone.
  { title: "Post" },
];

const HEADING = {
  eyebrow: "Contact",
  title: "Talk to the team",
  description: "Tell us what you are building.",
};

const FORM = { fields: CONTACT_FIELDS, submitLabel: "Send message" };

const RESULT = {
  successTitle: "Message sent",
  errorTitle: "Your message was not sent",
  slots: {
    successMessage: "We will reply within one working day.",
    errorMessage: "Please try again in a minute.",
  },
};

export const CONTACT_CASES: BlockCase<ContactCaseProps>[] = [
  { name: "default", props: { ...HEADING, ...FORM, methods: CONTACT_METHODS } },
  {
    name: "layout/stacked",
    props: { ...HEADING, ...FORM, layout: "stacked", methods: CONTACT_METHODS },
  },
  {
    name: "layout/cards",
    props: { ...HEADING, ...FORM, layout: "cards", methods: CONTACT_METHODS },
  },
  // No fields: no form and no panel, in any layout.
  {
    name: "layout/cards, no fields",
    props: { ...HEADING, layout: "cards", fields: [], methods: CONTACT_METHODS },
  },
  {
    name: "no fields",
    props: { title: "Get in touch", fields: [], methods: CONTACT_METHODS },
  },
  // No methods and no media: in split the intro is the heading alone.
  { name: "no methods", props: { ...HEADING, ...FORM } },
  {
    name: "layout/stacked, no methods",
    props: { title: "Send us a note", ...FORM, layout: "stacked" },
  },
  {
    name: "align/center",
    props: { ...HEADING, ...FORM, align: "center", methods: CONTACT_METHODS },
  },
  {
    name: "layout/cards, align/start",
    props: { ...HEADING, ...FORM, layout: "cards", align: "start", methods: CONTACT_METHODS },
  },
  { name: "every field", props: { title: "Contact", fields: EVERY_FIELD, submitLabel: "Send" } },
  { name: "topics", props: { title: "Contact", ...FORM, topics: CONTACT_TOPICS } },
  {
    name: "topics, defaultTopic",
    props: { title: "Contact", ...FORM, topics: CONTACT_TOPICS, defaultTopic: "support" },
  },
  // Controlled, and a topic the list lacks falls back to the first.
  {
    name: "topics, topic",
    props: { title: "Contact", ...FORM, topics: CONTACT_TOPICS, topic: "other" },
  },
  {
    name: "topics, unknown topic",
    props: { title: "Contact", ...FORM, topics: CONTACT_TOPICS, topic: "billing" },
  },
  {
    name: "slots",
    props: {
      ...HEADING,
      ...FORM,
      methods: CONTACT_METHODS,
      slots: {
        actions: "See the docs",
        media: "Office photo",
        captcha: "Captcha widget",
        note: "We never share your address.",
      },
    },
  },
  // Media is the split layout's alone: stacked ignores it.
  {
    name: "layout/stacked, media ignored",
    props: { title: "Contact", ...FORM, layout: "stacked", slots: { media: "Office photo" } },
  },
  // Media with no title and no methods still gets its intro.
  { name: "media alone", props: { ...FORM, slots: { media: "Office photo" } } },
  { name: "honeypot", props: { title: "Contact", ...FORM, honeypot: "company_site" } },
  {
    name: "status/submitting",
    props: { title: "Contact", ...FORM, topics: CONTACT_TOPICS, status: "submitting", ...RESULT },
  },
  { name: "status/success", props: { title: "Contact", ...FORM, status: "success", ...RESULT } },
  { name: "status/error", props: { title: "Contact", ...FORM, status: "error", ...RESULT } },
  // An Alert shows for the parts given: a title alone, a message alone.
  {
    name: "status/success, title only",
    props: { title: "Contact", ...FORM, status: "success", successTitle: "Message sent" },
  },
  {
    name: "status/error, message only",
    props: {
      title: "Contact",
      ...FORM,
      status: "error",
      slots: { errorMessage: "Please try again in a minute." },
    },
  },
  // Neither: no Alert at all, and the other status's words are not used.
  {
    name: "status/success, no words",
    props: { title: "Contact", ...FORM, status: "success", errorTitle: "Not sent" },
  },
  {
    name: "errors",
    props: {
      title: "Contact",
      ...FORM,
      errors: { email: "We could not reach that address.", unknown: "Not a field." },
    },
  },
  // No title: no SectionHeader, and the methods' titles are h2.
  {
    name: "no title",
    props: { "aria-label": "Contact", ...FORM, methods: CONTACT_METHODS },
  },
  {
    name: "headingLevel/3",
    props: { ...HEADING, ...FORM, headingLevel: 3, layout: "cards", methods: CONTACT_METHODS },
  },
  {
    name: "tone/inverse",
    props: {
      ...HEADING,
      ...FORM,
      tone: "inverse",
      topics: CONTACT_TOPICS,
      methods: CONTACT_METHODS,
    },
  },
  // ContactDialog, closed: its trigger and nothing else.
  {
    name: "dialog: closed",
    props: {
      dialog: true,
      trigger: "Contact sales",
      title: "Contact sales",
      description: "Tell us about your team.",
      ...FORM,
    },
  },
];

/**
 * Props for the scenarios that submit, which only a browser can: the fixture
 * answers each submission through `respond`.
 */
export const CONTACT_SENDS = {
  /** Valid from the start, with a topic moved off its default and a honeypot. */
  success: {
    title: "Contact",
    fields: FILLED,
    topics: CONTACT_TOPICS,
    defaultTopic: "support",
    honeypot: "company_site",
    submitLabel: "Send message",
    ...RESULT,
    respond: "success",
  },
  error: {
    title: "Contact",
    fields: FILLED,
    submitLabel: "Send message",
    ...RESULT,
    respond: "error",
  },
  /** The first invalid field is a Select: focus goes to its trigger. */
  selectFirst: {
    title: "Contact",
    fields: [EVERY_FIELD[4]!, CONTACT_FIELDS[2]!],
    submitLabel: "Send message",
  },
  messages: {
    title: "Contact",
    ...FORM,
    messages: { required: "Fill this in.", email: "That is not an address." },
  },
  dialog: {
    dialog: true,
    trigger: "Contact sales",
    title: "Contact sales",
    description: "Tell us about your team.",
    fields: CONTACT_FIELDS,
    topics: CONTACT_TOPICS,
    submitLabel: "Send message",
    slots: { note: "We never share your address." },
  },
  /** No description: the dialog is described by nothing. */
  dialogSuccess: {
    dialog: true,
    trigger: "Contact sales",
    title: "Contact sales",
    fields: FILLED,
    submitLabel: "Send message",
    ...RESULT,
    respond: "success",
  },
} satisfies Record<string, ContactCaseProps>;
