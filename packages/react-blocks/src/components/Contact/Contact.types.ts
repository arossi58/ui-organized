import type { ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type {
  BlockContactFieldData,
  BlockContactLayout,
  BlockContactMessagesData,
  BlockContactMethodData,
  BlockContactStatus,
  BlockContactSubmission,
  BlockContactTopicsData,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One field of a Contact form. The block holds its value and validates it. */
export type ContactField = BlockContactFieldData;

/** The question above the fields that sorts the message, answered with a SegmentedControl. */
export type ContactTopics = BlockContactTopicsData;

/** A way to get in touch beside or above the form: an address, a number, an office. */
export interface ContactMethod extends Omit<BlockContactMethodData, "icon" | "action"> {
  /** An icon, drawn in a FeaturedIcon: a registered name, or an icon component. */
  icon?: IconName | IconComponent;
  /** The address or number itself, as a link (`mailto:`, `tel:`). */
  action?: BlockLink;
}

/** What `Contact` and `ContactDialog` share: the form, and where it is in sending. */
export interface ContactFormProps {
  /**
   * The form's fields, in order. The block holds their values, validates them
   * when the form submits, and shows each error under its field.
   */
  fields: ContactField[];
  /** A question above the fields that sorts the message, such as "What is this about?". */
  topics?: ContactTopics;
  /** The chosen topic's value, controlled. */
  topic?: string;
  /** The topic chosen at first. Defaults to the first option. */
  defaultTopic?: string;
  /** Runs with a topic's value whenever the choice changes. */
  onTopicChange?: (topic: string) => void;
  /**
   * Where the form is in sending, which the caller sets. `submitting` disables
   * the form and shows the button loading. `success` shows the success Alert,
   * resets the form and moves focus to the Alert. `error` shows the error
   * Alert and keeps what was typed. Defaults to `idle`.
   */
  status?: BlockContactStatus;
  /** The success Alert's title. The Alert shows when it has a title or a message. */
  successTitle?: ReactNode;
  /** The success Alert's message. */
  successMessage?: ReactNode;
  /** The error Alert's title. The Alert shows when it has a title or a message. */
  errorTitle?: ReactNode;
  /** The error Alert's message. */
  errorMessage?: ReactNode;
  /**
   * Runs with the trimmed values when the form submits and every field is
   * valid. Sending them is the caller's: set `status` as it goes.
   */
  onContactSubmit?: (submission: BlockContactSubmission) => void;
  /**
   * Errors from the caller, such as a server's, by field name. They show under
   * their fields, over the block's own, until the field changes.
   */
  errors?: Record<string, string>;
  /**
   * The block's own validation messages. Defaults to "This field is required."
   * and "Enter a valid email address."
   */
  messages?: BlockContactMessagesData;
  /**
   * A field name. When set, the form holds a hidden field by that name that no
   * person can reach, and reports whether it was filled as the submission's
   * `trapped`. The block never drops a submission itself.
   */
  honeypot?: string;
  /** Between the fields and the button: a captcha widget. */
  captcha?: ReactNode;
  /** Under the button, such as a privacy line with a link. */
  note?: ReactNode;
}

export interface ContactProps
  extends BlockSectionProps, BlockHeadingProps, Omit<ContactFormProps, "fields"> {
  /**
   * `split` sets the heading, the methods and the media beside the form from
   * the `md` breakpoint. `stacked` is one column: heading, form, then the
   * methods in a row. `cards` puts the methods in a row of Cards over the
   * form. Defaults to `split`.
   */
  layout?: BlockContactLayout;
  /**
   * Whether the heading centres or starts at the edge. Defaults to `start` for
   * `split`, and `center` for `stacked` and `cards`.
   */
  align?: BlockAlign;
  /** The form's fields. None means no form, which suits `cards`. */
  fields: ContactField[];
  /** The other ways to get in touch. */
  methods?: ContactMethod[];
  /** The submit button's text. Required when there are fields. */
  submitLabel?: ReactNode;
  /** `split` only: beside the form, under the methods, such as a photo or a map. */
  media?: ReactNode;
  /** A fallback for method links without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

export interface ContactDialogProps extends ContactFormProps {
  /** Whether the dialog is open, controlled. */
  open?: boolean;
  /** Whether it starts open. Defaults to false. */
  defaultOpen?: boolean;
  /**
   * Runs when the dialog opens or closes. It never closes itself after a
   * submission: close it from here when `status` is `success`, or leave the
   * success Alert up.
   */
  onOpenChange?: (open: boolean) => void;
  /** The element that opens the dialog, such as a `<Button>`. */
  trigger?: ReactElement;
  /** The dialog's heading, and its accessible name. */
  title: ReactNode;
  /** A sentence under the title. */
  description?: ReactNode;
  /** The submit button's text. */
  submitLabel: ReactNode;
  /** Added to the dialog's popup. */
  className?: string;
}
