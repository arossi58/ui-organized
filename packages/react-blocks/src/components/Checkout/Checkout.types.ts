import type { ReactElement, ReactNode } from "react";
import type {
  BlockCheckoutChoiceData,
  BlockCheckoutLayout,
  BlockCheckoutLineData,
  BlockCheckoutMessagesData,
  BlockCheckoutStatus,
  BlockContactFieldData,
  BlockOrderSummaryData,
} from "@ui-organized/blocks-core";
import type { BlockHeadingProps, BlockSectionProps, RenderLink } from "../../types.js";

/** One field of a Checkout section: Contact's field, drawn and checked the same way. */
export type CheckoutField = BlockContactFieldData;

/** One choice of a Checkout section, drawn as a radio card. */
export type CheckoutChoice = BlockCheckoutChoiceData;

interface CheckoutSectionBase {
  /** A stable key. */
  id: string;
  /** The group's `<legend>`, styled as a heading. */
  title: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
}

/** A group of fields, such as a shipping address. */
export interface CheckoutFieldsSection extends CheckoutSectionBase {
  /** The group's fields, in order. Give each the `autoComplete` token for what it asks. */
  fields: CheckoutField[];
  choices?: undefined;
  content?: undefined;
}

/** A group where one choice is made, such as a delivery method, drawn as radio cards. */
export interface CheckoutChoicesSection extends CheckoutSectionBase {
  /** The choices. A choice's `price` is part of its card's title. */
  choices: CheckoutChoice[];
  /** The key the chosen value is stored under. */
  name: string;
  /** Whether one must be chosen before the form submits. */
  required?: boolean;
  fields?: undefined;
  content?: undefined;
}

/** A group the caller fills, such as the payment provider's own element. */
export interface CheckoutContentSection extends CheckoutSectionBase {
  /** What the group holds. The block never draws a card field. */
  content: ReactNode;
  fields?: undefined;
  choices?: undefined;
}

/** One group of a Checkout's form: fields, choices, or the caller's own content. */
export type CheckoutSection =
  | CheckoutFieldsSection
  | CheckoutChoicesSection
  | CheckoutContentSection;

/** One line of the order a Checkout summarises. Every amount is the text to show. */
export interface CheckoutLine extends Omit<BlockCheckoutLineData, "title" | "description"> {
  /** The product's name. With an `href` it is the link to the product. */
  title: ReactNode;
  /** What was chosen, such as "Large, Moss". */
  description?: ReactNode;
}

export interface CheckoutProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * `split` sets the order beside the form from the `md` breakpoint, where it
   * stays in view as the form scrolls. `stacked` is one column, the order over
   * the form. Defaults to `split`.
   */
  layout?: BlockCheckoutLayout;
  /** The form's groups, in order. Each is a `<fieldset>` named by its title. */
  sections: CheckoutSection[];
  /** Every field's and choice's value by name, controlled. */
  values?: Record<string, string>;
  /** The values the form starts with, over each field's own `defaultValue`. */
  defaultValues?: Record<string, string>;
  /** Runs with every value whenever one changes. */
  onValuesChange?: (values: Record<string, string>) => void;
  /**
   * Errors from the caller, such as a server's, by field or choice name. They
   * show under their controls, over the block's own, until the control changes.
   */
  errors?: Record<string, string>;
  /**
   * The block's own validation messages. Defaults to "This field is required.",
   * "Enter a valid email address." and "Choose an option."
   */
  messages?: BlockCheckoutMessagesData;
  /** The order's lines, over its sums. */
  lines?: CheckoutLine[];
  /** The order's sums, formatted: its rows, then the total. */
  summary: BlockOrderSummaryData;
  /** The heading over the order, such as "Order summary". */
  summaryTitle: ReactNode;
  /** Between the order's lines and its sums: a promo-code field. */
  summaryNote?: ReactNode;
  /** The submit button's text, such as "Pay £54.95". */
  submitLabel: ReactNode;
  /**
   * Where the request is, which the caller sets. `submitting` shows the button
   * loading and stops a second submit; the fields stay editable. `error` shows
   * `errorMessage` over the button. Defaults to `idle`.
   */
  status?: BlockCheckoutStatus;
  /** What went wrong, shown in an Alert when `status` is `error`. */
  errorMessage?: ReactNode;
  /**
   * Runs with the trimmed values when the form submits and every control is
   * valid. Taking the payment is the caller's: set `status` as it goes.
   */
  onCheckoutSubmit?: (values: Record<string, string>) => void;
  /** Small print over the button, such as a line with a link to the terms. */
  terms?: ReactNode;
  /**
   * A line's quantity as it is written under its title; `{count}` is the
   * number. Defaults to "Quantity: {count}".
   */
  lineQuantityLabel?: string;
  /**
   * How a choice with a price is titled; `{label}` and `{price}` are the
   * choice's. Defaults to "{label}, {price}".
   */
  choiceLabel?: string;
  /** Read in place of a struck-through price; `{price}` is the old price. Defaults to "Was {price}". */
  compareAtLabel?: string;
  /** Read in place of the price beside a struck-through one. Defaults to "Now {price}". */
  priceLabel?: string;
  /** A fallback for the lines' links, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
