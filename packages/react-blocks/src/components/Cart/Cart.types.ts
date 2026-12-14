import type { ReactElement, ReactNode } from "react";
import type {
  BlockCartLineData,
  BlockCartVariant,
  BlockOrderSummaryData,
} from "@ui-organized/blocks-core";
import type { BlockHeadingProps, BlockSectionProps, RenderLink } from "../../types.js";

/** One line of a cart. Every amount is the text to show: the block does no sums. */
export interface CartLine extends Omit<BlockCartLineData, "title" | "description"> {
  /** The product's name. With an `href` it is the link to the product. */
  title: ReactNode;
  /**
   * The title as plain text, for the names of the line's quantity field and
   * remove button. Needed only when `title` is not a string; without it the
   * block reads the text out of the node.
   */
  titleText?: string;
  /** What was chosen, such as "Large, Moss". */
  description?: ReactNode;
}

export interface CartProps extends BlockSectionProps, Omit<BlockHeadingProps, "title"> {
  /**
   * `drawer` opens the cart in a Sheet from the edge, from the caller's
   * `trigger` or the `open` prop. `page` is a section of a page, with the sums
   * beside the lines from the `lg` breakpoint. Defaults to `drawer`.
   *
   * A drawer takes `className`, the ref and any other attribute on the Sheet's
   * popup, and has no use for `tone`, `padding`, `width`, `eyebrow`, `actions`,
   * `headingLevel` or `render`.
   */
  variant?: BlockCartVariant;
  /** The cart's lines, in order. With none, `empty` shows in their place. */
  lines: CartLine[];
  /** The order's sums, formatted: its rows, then the total. */
  summary?: BlockOrderSummaryData;
  /** The Sheet's title, or the section's heading. */
  title: ReactNode;
  /** `drawer` only: whether it is open, controlled. */
  open?: boolean;
  /** `drawer` only: whether it starts open. Defaults to false. */
  defaultOpen?: boolean;
  /** `drawer` only: runs when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** `drawer` only: the element that opens it, such as a `<Button>`. */
  trigger?: ReactElement;
  /**
   * Runs with a line's id and its new quantity, from 1 to the line's
   * `maxQuantity`. The block holds no cart: set the line's `quantity` from here.
   */
  onLineQuantityChange?: (id: string, quantity: number) => void;
  /**
   * Runs with a line's id when its remove button is pressed. Once the line
   * leaves `lines`, focus moves to the next line's remove button, or the
   * previous one's, or the empty state.
   */
  onLineRemove?: (id: string) => void;
  /**
   * Names each line's quantity field for a screen reader; `{title}` is the
   * line's title. Defaults to "Quantity: {title}".
   */
  quantityLabel?: string;
  /** Names each line's remove button; `{title}` is the line's title. Defaults to "Remove {title}". */
  removeLabel?: string;
  /** Read in place of a struck-through price; `{price}` is the old price. Defaults to "Was {price}". */
  compareAtLabel?: string;
  /** Read in place of the price beside a struck-through one. Defaults to "Now {price}". */
  priceLabel?: string;
  /** The checkout button's text. */
  checkoutLabel: ReactNode;
  /** Where checkout lives. With it the button is a link, through `renderLink` when set. */
  checkoutHref?: string;
  /** Runs when the checkout button is pressed. */
  onCheckout?: () => void;
  /** Shows the checkout button loading, while the caller's request runs. */
  checkingOut?: boolean;
  /** A second button back to the shop. Without it there is none. */
  continueLabel?: ReactNode;
  /** Where the shop lives. With it the second button is a link. */
  continueHref?: string;
  /** Runs when the second button is pressed. Without a `continueHref`, a drawer also closes. */
  onContinue?: () => void;
  /** What shows when there are no lines, such as an `<EmptyState>`. */
  empty: ReactNode;
  /** Above the sums: a promo-code field, a shipping note. */
  note?: ReactNode;
  /** Under the buttons: payment marks, small print. */
  footer?: ReactNode;
  /**
   * What just happened, in the caller's words, such as "Basil pod removed".
   * It is announced politely when it changes, and never drawn.
   */
  statusLabel?: string;
  /** A fallback for the line and button links, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** `page` only: the element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
