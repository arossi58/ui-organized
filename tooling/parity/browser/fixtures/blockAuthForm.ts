/**
 * The cases AuthForm is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package.
 *
 * Text is passed as strings: `title`, `description`, `submitLabel`,
 * `providersLabel`, `strengthLabel`, the `labels`, and a footer link's `text`.
 * Links are blocks-core's `BlockLinkData` with an `href`. A router link is not
 * in these cases: every framework overrides a link its own way, so the ports'
 * unit tests cover it. Nor is a swapped host (React's `render`). The block has
 * one tone case, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. AuthForm has six: `logo`
 *    (over the heading), `media` (`split` only, the panel beside the form),
 *    `providers` (under the form, after a divider), `terms` (under the
 *    button), and `errorMessage` and `successMessage` (the Alerts' bodies).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── Two props that are the fixture's, not the block's ───────────────────────
 *
 *  - `respond` plays the caller. The fixture holds `status` in state, starting
 *    from the case's `status` (or `idle`), and sets it to `respond` when the
 *    block calls `onAuthSubmit`, in the same tick. Without `respond` the
 *    fixture passes `status` straight through and ignores submissions.
 *  - `resend` is the block's `resend` without its callback: the fixture adds
 *    an `onResend` that does nothing.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The fields are blocks-core's (`authFields`: the mode's defaults, or the
 * caller's, with `labels` laid over either). A `text` or `email` field is the
 * library's Input, a `password` its PasswordInput, and a `code` its PinInput
 * with `length` boxes (`authCodeLength`) and `otp` when the field's
 * `autoComplete` is `one-time-code`. Each is given `label`, `helperText` (the
 * field's `description`), `error`, `required`, `name`, `placeholder`,
 * `autoComplete` and `disabled` (while `submitting`). A PinInput is given
 * `error` as a boolean, and the message is the library's FieldError with
 * `role="alert"`, straight after it in the field's cell.
 *
 * A password or a code is never in markup a server renders: blocks-core's
 * `authShownValues` blanks them until the block has mounted, so the SSR
 * comparison and the browser's differ for the `values` case, by design.
 * Defaults for them are dropped altogether (`authInitialValues`).
 *
 * Validation and the submission are blocks-core's (`validateAuth`,
 * `firstInvalidAuthField`, `authSubmission`), and the merge with the caller's
 * `errors` is Contact's (`mergeContactErrors`). After a submit with errors
 * focus is on the first invalid field's `.field__control`, or a code's first
 * `.pin-input__cell`. A code that is completed by the reader submits the form
 * in the same tick, unless `autoSubmit` is false. When `status` becomes
 * `success` and there is a `successMessage`, the form and the providers are
 * replaced by `div.block-auth-form__result` and focus is on it.
 */
import type {
  BlockAuthFieldData,
  BlockAuthLayout,
  BlockAuthLinkData,
  BlockAuthMessagesData,
  BlockAuthMode,
  BlockAuthStatus,
  BlockPasswordStrengthData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A field as a case holds it: blocks-core's, and the shortest value it takes. */
export type AuthFormCaseField = BlockAuthFieldData & { minLength?: number };

/**
 * Slots: `logo`, `media`, `providers`, `terms`, `errorMessage`,
 * `successMessage`. `respond` and `resend` are the fixture's: see above.
 */
export type AuthFormCaseProps = {
  mode: BlockAuthMode;
  layout?: BlockAuthLayout;
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  fields?: AuthFormCaseField[];
  labels?: Record<string, string>;
  values?: Record<string, string>;
  defaultValues?: Record<string, string>;
  errors?: Record<string, string>;
  messages?: BlockAuthMessagesData;
  remember?: { label: string; defaultChecked?: boolean };
  fieldLink?: BlockAuthLinkData;
  footerLink?: { text?: string; link: BlockAuthLinkData };
  providersLabel?: string;
  passwordStrength?: BlockPasswordStrengthData;
  strengthLabel?: string;
  submitLabel: string;
  status?: BlockAuthStatus;
  autoSubmit?: boolean;
  mediaPosition?: "start" | "end";
  fill?: boolean;
  tone?: BlockTone;
  "aria-label"?: string;
  slots?: ParitySlots;
  resend?: { label: string; disabled?: boolean; note?: string };
  respond?: "submitting" | "error" | "success";
};

export const AUTH_LABELS: Record<string, string> = {
  name: "Full name",
  email: "Email",
  password: "Password",
  confirm: "Confirm password",
  code: "Code",
};

const SIGN_IN = {
  mode: "sign-in",
  title: "Sign in",
  labels: AUTH_LABELS,
  submitLabel: "Sign in",
} satisfies AuthFormCaseProps;

const SIGN_UP = {
  mode: "sign-up",
  title: "Create your account",
  labels: AUTH_LABELS,
  submitLabel: "Create account",
} satisfies AuthFormCaseProps;

const FORGOT = {
  mode: "forgot-password",
  title: "Reset your password",
  labels: AUTH_LABELS,
  submitLabel: "Send the link",
} satisfies AuthFormCaseProps;

const RESET = {
  mode: "reset-password",
  title: "Choose a new password",
  labels: AUTH_LABELS,
  submitLabel: "Save password",
} satisfies AuthFormCaseProps;

const VERIFY = {
  mode: "verify",
  title: "Check your email",
  labels: AUTH_LABELS,
  submitLabel: "Verify",
} satisfies AuthFormCaseProps;

const FORGOT_LINK: BlockAuthLinkData = { label: "Forgot password?", href: "/forgot" };

/** The caller's own list: a description, a placeholder, a short code, and a name used twice. */
const OWN_FIELDS: AuthFormCaseField[] = [
  {
    name: "handle",
    label: "Username",
    description: "Letters and numbers.",
    placeholder: "rowan",
    required: true,
    autoComplete: "username",
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    required: true,
    autoComplete: "current-password",
    minLength: 8,
  },
  { name: "pin", label: "PIN", type: "code", length: 4, description: "Four digits." },
  { name: "handle", label: "Again" },
];

export const AUTH_FORM_CASES: BlockCase<AuthFormCaseProps>[] = [
  { name: "default", props: SIGN_IN },
  { name: "mode/sign-up", props: SIGN_UP },
  { name: "mode/forgot-password", props: FORGOT },
  { name: "mode/reset-password", props: RESET },
  { name: "mode/verify", props: VERIFY },
  {
    name: "heading",
    props: { ...SIGN_IN, description: "Welcome back.", slots: { logo: "Logo" } },
  },
  { name: "headingLevel/2", props: { ...SIGN_IN, headingLevel: 2 } },
  { name: "aria-label", props: { ...SIGN_IN, "aria-label": "Sign in to the app" } },
  {
    name: "layout/split",
    props: { ...SIGN_IN, layout: "split", slots: { media: "A photograph", logo: "Logo" } },
  },
  {
    name: "layout/split, mediaPosition/start",
    props: {
      ...SIGN_IN,
      layout: "split",
      mediaPosition: "start",
      slots: { media: "A photograph" },
    },
  },
  // No media: the form's column alone, and still no card.
  { name: "layout/split, no media", props: { ...SIGN_IN, layout: "split" } },
  // Media is the split layout's alone.
  { name: "centered, media ignored", props: { ...SIGN_IN, slots: { media: "A photograph" } } },
  { name: "fill", props: { ...SIGN_IN, fill: true } },
  // A name used twice is drawn once; `labels` is optional beside `fields`.
  { name: "fields", props: { ...SIGN_IN, labels: undefined, fields: OWN_FIELDS } },
  // `labels` lies over the caller's fields too, by name.
  {
    name: "fields, relabelled",
    props: { ...SIGN_IN, fields: OWN_FIELDS, labels: { handle: "Your username", pin: "Your PIN" } },
  },
  // A label the mode has no field for is ignored, and a field without one is unnamed.
  { name: "labels, partial", props: { ...SIGN_IN, labels: { email: "Work email", extra: "No" } } },
  // Text shows; a default for a password is dropped.
  {
    name: "defaultValues",
    props: { ...SIGN_IN, defaultValues: { email: "rowan@example.com", password: "swordfish" } },
  },
  // Controlled: the password is blank in a server's markup and filled once mounted.
  {
    name: "values",
    props: { ...SIGN_IN, values: { email: "rowan@example.com", password: "swordfish" } },
  },
  { name: "values, code", props: { ...VERIFY, values: { code: "123456" } } },
  {
    name: "errors",
    props: {
      ...SIGN_IN,
      errors: { email: "No account has that address.", unknown: "Not a field." },
    },
  },
  // A code's error is the block's own alert, after the boxes.
  { name: "errors, code", props: { ...VERIFY, errors: { code: "That code has expired." } } },
  { name: "remember", props: { ...SIGN_IN, remember: { label: "Keep me signed in" } } },
  {
    name: "remember, checked",
    props: { ...SIGN_IN, remember: { label: "Keep me signed in", defaultChecked: true } },
  },
  // Only signing in has it.
  { name: "remember, ignored", props: { ...SIGN_UP, remember: { label: "Keep me signed in" } } },
  { name: "fieldLink", props: { ...SIGN_IN, fieldLink: FORGOT_LINK } },
  // The first password's cell alone.
  { name: "fieldLink, two passwords", props: { ...RESET, fieldLink: FORGOT_LINK } },
  // No password, no link.
  { name: "fieldLink, ignored", props: { ...FORGOT, fieldLink: FORGOT_LINK } },
  {
    name: "footerLink",
    props: {
      ...SIGN_IN,
      footerLink: { text: "New here?", link: { label: "Create an account", href: "/sign-up" } },
    },
  },
  {
    name: "footerLink, no text",
    props: { ...FORGOT, footerLink: { link: { label: "Back to sign in", href: "/sign-in" } } },
  },
  {
    name: "providers",
    props: { ...SIGN_IN, providersLabel: "or", slots: { providers: "Use a passkey" } },
  },
  // An unlabelled divider is a separator.
  { name: "providers, no label", props: { ...SIGN_IN, slots: { providers: "Use a passkey" } } },
  // A label alone draws nothing.
  { name: "providersLabel, ignored", props: { ...SIGN_IN, providersLabel: "or" } },
  ...([0, 1, 2, 3, 4] as const).map((score) => ({
    name: `passwordStrength/${score}`,
    props: {
      ...SIGN_UP,
      passwordStrength: { score, label: ["None", "Weak", "Fair", "Good", "Strong"][score]! },
    },
  })),
  {
    name: "strengthLabel",
    props: {
      ...SIGN_UP,
      passwordStrength: { score: 2, label: "Fair" },
      strengthLabel: "Strength: {label}",
    },
  },
  // No field asks for it.
  {
    name: "passwordStrength, ignored",
    props: { ...SIGN_IN, passwordStrength: { score: 2, label: "Fair" } },
  },
  { name: "terms", props: { ...SIGN_UP, slots: { terms: "By joining you agree to the terms." } } },
  { name: "resend", props: { ...VERIFY, resend: { label: "Send a new code" } } },
  {
    name: "resend, disabled",
    props: {
      ...VERIFY,
      resend: {
        label: "Send a new code",
        disabled: true,
        note: "You can ask again in 30 seconds.",
      },
    },
  },
  // Only verifying has it.
  { name: "resend, ignored", props: { ...SIGN_IN, resend: { label: "Send a new code" } } },
  {
    name: "status/submitting",
    props: {
      ...SIGN_IN,
      remember: { label: "Keep me signed in" },
      defaultValues: { email: "rowan@example.com" },
      status: "submitting",
    },
  },
  {
    name: "status/submitting, verify",
    props: { ...VERIFY, resend: { label: "Send a new code" }, status: "submitting" },
  },
  {
    name: "status/error",
    props: {
      ...SIGN_IN,
      defaultValues: { email: "rowan@example.com" },
      status: "error",
      slots: { errorMessage: "That email and password do not match." },
    },
  },
  // No message: no Alert at all.
  { name: "status/error, no message", props: { ...SIGN_IN, status: "error" } },
  // A message shows for its own status alone.
  {
    name: "status/idle, messages ignored",
    props: { ...SIGN_IN, slots: { errorMessage: "No.", successMessage: "Yes." } },
  },
  // The form and the providers give way; the heading and the footer link stay.
  {
    name: "status/success",
    props: {
      ...SIGN_IN,
      status: "success",
      providersLabel: "or",
      footerLink: { link: { label: "Back to sign in", href: "/sign-in" } },
      slots: { successMessage: "You are signed in.", providers: "Use a passkey", terms: "Terms." },
    },
  },
  // No message: the form stays.
  { name: "status/success, no message", props: { ...SIGN_IN, status: "success" } },
  {
    name: "everything",
    props: {
      ...SIGN_IN,
      description: "Welcome back.",
      remember: { label: "Keep me signed in" },
      fieldLink: FORGOT_LINK,
      footerLink: { text: "New here?", link: { label: "Create an account", href: "/sign-up" } },
      providersLabel: "or",
      slots: { logo: "Logo", providers: "Use a passkey", terms: "Terms." },
    },
  },
  { name: "tone/inverse", props: { ...SIGN_IN, tone: "inverse" } },
];

const FILLED = { email: "rowan@example.com" };

/** Props for the scenarios that type and submit, which only a browser can. */
export const AUTH_FORM_SENDS = {
  /** The email is there from the start: one password and the form is valid. */
  submitting: { ...SIGN_IN, defaultValues: FILLED, respond: "submitting" },
  error: {
    ...SIGN_IN,
    defaultValues: FILLED,
    slots: { errorMessage: "That email and password do not match." },
    respond: "error",
  },
  success: {
    ...SIGN_IN,
    defaultValues: FILLED,
    remember: { label: "Keep me signed in" },
    slots: { successMessage: "You are signed in." },
    respond: "success",
  },
  messages: {
    ...SIGN_IN,
    messages: { required: "Fill this in.", email: "That is not an address." },
  },
  /** Eight or more, and the second the same as the first. */
  reset: {
    ...RESET,
    fields: [
      {
        name: "password",
        label: "New password",
        type: "password",
        required: true,
        autoComplete: "new-password",
        minLength: 8,
      },
      {
        name: "confirm",
        label: "Confirm password",
        type: "password",
        required: true,
        autoComplete: "new-password",
      },
    ],
  },
  strength: { ...SIGN_UP, passwordStrength: { score: 2, label: "Fair" } },
  /** Four boxes, so a scenario fills them in four keys. */
  code: {
    ...VERIFY,
    labels: undefined,
    fields: [
      {
        name: "code",
        label: "Code",
        type: "code",
        length: 4,
        required: true,
        autoComplete: "one-time-code",
      },
    ],
    resend: { label: "Send a new code" },
    slots: { successMessage: "Your address is confirmed." },
    respond: "success",
  },
  codeByButton: {
    ...VERIFY,
    labels: undefined,
    fields: [{ name: "code", label: "Code", type: "code", length: 4, required: true }],
    autoSubmit: false,
    slots: { successMessage: "Your address is confirmed." },
    respond: "success",
  },
} satisfies Record<string, AuthFormCaseProps>;
