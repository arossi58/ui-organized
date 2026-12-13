import type { ReactElement, ReactNode } from "react";
import type {
  BlockAuthFieldData,
  BlockAuthLayout,
  BlockAuthMessagesData,
  BlockAuthMode,
  BlockAuthStatus,
  BlockAuthSubmission,
  BlockPasswordStrengthData,
} from "@ui-organized/blocks-core";
import type { BlockLink, BlockSectionProps, RenderLink } from "../../types.js";

/**
 * One field of an AuthForm: Contact's field, drawn and checked the same way,
 * with `password` (a PasswordInput) and `code` (a PinInput) among its types.
 */
export interface AuthField extends BlockAuthFieldData {
  /** The fewest characters the field takes. Shorter, it shows the `minLength` message. */
  minLength?: number;
}

/** A link beside an AuthForm's fields or under its button. */
export type AuthLink = BlockLink;

/** The line under an AuthForm's button, such as "New here? Create an account". */
export interface AuthFooterLink {
  /** The words before the link, such as "New here?". */
  text?: ReactNode;
  /** The link itself. */
  link: AuthLink;
}

/** The "remember me" box of a `sign-in` form. */
export interface AuthRemember {
  /** The box's label, such as "Keep me signed in". */
  label: string;
  /** Whether it starts ticked. Defaults to false. */
  defaultChecked?: boolean;
}

/** The second action under a `verify` form's code, such as "Send a new code". */
export interface AuthResend {
  /** The button's text. */
  label: string;
  /** Runs when it is pressed. Sending the code, and any wait before the next, are the caller's. */
  onResend: () => void;
  /** Whether it can't be pressed, as while the caller's own timer runs. */
  disabled?: boolean;
  /** A line beside it, such as "You can ask again in 30 seconds". */
  note?: string;
}

interface AuthFormBaseProps extends Omit<BlockSectionProps, "children"> {
  /**
   * Which form it is: `sign-in`, `sign-up`, `forgot-password`,
   * `reset-password`, or `verify` (a one-time code). It sets the fields the
   * form has when `fields` is not given, and is handed back in the submission.
   */
  mode: BlockAuthMode;
  /**
   * `centered` is a card in the middle of the section. `split` sets the form
   * beside `media` from the `md` breakpoint. Defaults to `centered`.
   */
  layout?: BlockAuthLayout;
  /** The form's title, and the section's accessible name. */
  title: ReactNode;
  /** A sentence under the title. */
  description?: ReactNode;
  /** Above the title: the product's logo. */
  logo?: ReactNode;
  /** The title's heading level. Defaults to 1: a sign-in page's title is the page's. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * The values by field name, controlled. A password or a code in it is
   * shown only once the form has mounted, never in markup a server renders.
   */
  values?: Record<string, string>;
  /**
   * The values the form starts with, by field name. A password or a code
   * always starts empty, whatever this says.
   */
  defaultValues?: Record<string, string>;
  /** Runs with every value whenever one changes. */
  onValuesChange?: (values: Record<string, string>) => void;
  /**
   * Errors from the caller, such as a server's, by field name. They show under
   * their fields, over the block's own, until the field changes.
   */
  errors?: Record<string, string>;
  /**
   * The block's own validation messages: `required`, `email`, `minLength`
   * (with `{count}`), `mismatch` (the confirm field) and `code` (boxes left
   * empty). Each has an English default.
   */
  messages?: BlockAuthMessagesData;
  /** `sign-in` only: a "remember me" checkbox, reported as the submission's `remember`. */
  remember?: AuthRemember;
  /** A link on the first password field's label line, such as "Forgot password?". */
  fieldLink?: AuthLink;
  /** A line under the form, such as "New here? Create an account". */
  footerLink?: AuthFooterLink;
  /**
   * Under the form: the caller's own buttons for signing in another way. The
   * block draws no provider's button or mark of its own.
   */
  providers?: ReactNode;
  /** The text of the divider over `providers`, such as "or". Without it the divider is a plain rule. */
  providersLabel?: ReactNode;
  /**
   * How strong the password is as typed, by the caller's own check, drawn
   * under a field with `strength`. The block never scores a password.
   */
  passwordStrength?: BlockPasswordStrengthData;
  /**
   * The strength meter's accessible name. `{label}` is the strength's own
   * word. Defaults to "Password strength: {label}".
   */
  strengthLabel?: string;
  /** The submit button's text. */
  submitLabel: ReactNode;
  /**
   * Where the request is, which the caller sets. `submitting` disables the
   * form and shows the button loading. `error` shows `errorMessage` in an
   * Alert and keeps what was typed. `success` shows `successMessage` in place
   * of the form and moves focus to it. Defaults to `idle`.
   */
  status?: BlockAuthStatus;
  /** The error Alert's message, shown on `error`. */
  errorMessage?: ReactNode;
  /** Shown in place of the form on `success`, such as "Check your email for a link". */
  successMessage?: ReactNode;
  /**
   * Runs with the mode and the values when the form submits and every field
   * is valid. Text is trimmed; a password or a code is as typed. Signing in is
   * the caller's: set `status` as it goes.
   */
  onAuthSubmit?: (submission: BlockAuthSubmission) => void;
  /**
   * Whether a `code` field submits the form by itself once every box is
   * filled. Defaults to true.
   */
  autoSubmit?: boolean;
  /** `verify` only: a second action under the code, such as "Send a new code". */
  resend?: AuthResend;
  /** Small print under the button, such as a line about terms with a link. */
  terms?: ReactNode;
  /** `split` only: the panel beside the form, such as a picture. Not drawn below the `md` breakpoint. */
  media?: ReactNode;
  /** `split` only: which side of the form the media is on. Defaults to `end`. */
  mediaPosition?: "start" | "end";
  /**
   * Whether the section is at least as tall as the window (`100svh`), for a
   * page that is only this form. Without it the section fills the height it is
   * given. Defaults to false.
   */
  fill?: boolean;
  /** A fallback for links without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

/** With the mode's own fields, `labels` names each of them. */
interface AuthFormDefaultFields {
  /**
   * The form's fields, in order. Without it the form has its mode's own:
   * `email` and `password` to sign in; `name`, `email` and `password` to sign
   * up; `email` to ask for a reset; `password` and `confirm` to reset; `code`
   * to verify. Those carry their autofill tokens and no labels: `labels`
   * supplies them.
   */
  fields?: undefined;
  /**
   * Each field's label, by field name. Required with the mode's own fields,
   * which have none; with `fields`, a label here replaces the field's own.
   */
  labels: Record<string, string>;
}

/** With the caller's own fields, each has its label already. */
interface AuthFormOwnFields {
  fields: AuthField[];
  labels?: Record<string, string>;
}

export type AuthFormProps = AuthFormBaseProps & (AuthFormDefaultFields | AuthFormOwnFields);
