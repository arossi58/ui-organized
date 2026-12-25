import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type { ButtonProps } from "@ui-organized/svelte";
import type {
  BlockAlign,
  BlockAuthFieldData,
  BlockContactFieldData,
  BlockCountdownData,
  BlockEntryLayout,
  BlockImageData,
  BlockOrderSummaryData,
  BlockProductPriceData,
  BlockProductPriceVariants,
  BlockProductRatingData,
  BlockProductRatingVariants,
  BlockPersonData,
  CountdownTimerSize,
  CountdownTimerVariant,
} from "@ui-organized/blocks-core";
import type { BlockLink, BlockLinkSnippet } from "../types.js";

/** BlockLinkButton's props: one link, the block's override, and the Button's look. */
export interface BlockLinkButtonProps {
  link: BlockLink;
  /** The block's `link` snippet, which renders the link as the caller's own element. */
  render?: BlockLinkSnippet;
  /** Defaults to `link-neutral`. */
  intent?: ButtonProps["intent"];
  size?: ButtonProps["size"];
  /** Added to the Button's classes, as React's `blockLink` takes a `className`. */
  class?: string;
  /**
   * An icon drawn in place of the label, as an icon-only Button: a Team
   * member's profile link. Name the link with `aria-label`.
   */
  icon?: ButtonProps["icon"];
  /**
   * An icon drawn before the link's content, which stays: a LinkPage's
   * stacked link. Ignored with `icon`.
   */
  startIcon?: ButtonProps["icon"];
  /**
   * Shows the link loading, as the library Button does: busy, with no `href`
   * to follow. A Cart's checkout link while the caller's request runs.
   */
  loading?: boolean;
  /** The link's accessible name, when its content isn't one: an icon or an avatar. */
  "aria-label"?: string;
  /**
   * More attributes and listeners for the link, such as the props a Tooltip's
   * `asChild` hands its trigger. A `onclick` among them runs before the link's
   * own `onClick`.
   */
  attrs?: HTMLAttributes<HTMLElement>;
  /** What the link holds in place of its label, such as a LogoCloud's logo. */
  children?: Snippet;
}

/** BlockHeader's props: SectionHeader's at the `lg` size, with the title's id. */
export interface BlockHeaderProps {
  /** The id on the title's text, which names the block's section. */
  titleId: string;
  title: string;
  description?: string;
  actions?: Snippet;
  align?: BlockAlign;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** BlockCountdown's props: when it ends, the block's own classes, and how its timer is drawn. */
export interface BlockCountdownProps {
  /** When it ends, and the units it shows. */
  countdown: BlockCountdownData;
  /** The block's own class for the wrapper, such as `block-banner__countdown`. */
  class: string;
  /** The block's own class for the invisible timer that holds the place before mount. */
  placeholderClass: string;
  /** How the block draws its timer, the placeholder and the running one alike. */
  size?: CountdownTimerSize;
  variant?: CountdownTimerVariant;
  /** Runs when the countdown reaches zero, or after mount when it already has. */
  onComplete?: () => void;
}

/** BlockEntry's props: what an entry card is drawn from, a post in BlogPosts or a project in Portfolio. */
export interface BlockEntryProps {
  /** How the picture and the text are arranged. */
  layout: BlockEntryLayout;
  /** The title's heading level. */
  level: number;
  image?: BlockImageData;
  tags?: string[];
  /** Whether the tags go over the title (a post) or under the text (a project). */
  tagsFirst: boolean;
  title: string;
  /** The excerpt or the description. */
  text?: string;
  /** Where the entry lives. With an `href` the title is a link, stretched over the card. */
  link: Pick<BlockLink, "id" | "href" | "onClick">;
  /** The block's `link` snippet, which renders the title's link as the caller's own element. */
  render?: BlockLinkSnippet;
  /** What follows the text: a post's byline. */
  children?: Snippet;
}

/** BlockField's props: one field of a form built from data, and what the form says about it. */
export interface BlockFieldProps {
  field: BlockContactFieldData | BlockAuthFieldData;
  /** The field's value now. */
  value: string;
  /** What is wrong with it, shown under the control. */
  error?: string;
  /** Whether the control takes no input, as while a form is sending. */
  disabled?: boolean;
  /** Runs with the new value whenever the reader changes it. */
  onValueChange: (value: string) => void;
  /** A `code` field only: runs with the value once every box is filled. */
  onValueComplete?: (value: string) => void;
}

/** ProductPrice's props: a price, the size of its type, and its hidden words. */
export interface ProductPriceProps {
  price: BlockProductPriceData;
  /** The size of its type: a cart line's (`sm`), a card's (`md`) or a product page's (`lg`). */
  size: NonNullable<BlockProductPriceVariants["size"]>;
  /** Read with the price beside a struck-through one. `{price}` is the price. */
  priceLabel?: string;
  /** Read with a struck-through price. `{price}` is the old price. */
  compareAtLabel?: string;
  /** The block's own class on the price's root, after the shared ones. */
  class?: string;
}

/** ProductRating's props: a rating, the size of its count, and its words. */
export interface ProductRatingProps {
  rating: BlockProductRatingData;
  /** The size of its count: a card's (`sm`) or a product page's (`md`). */
  size: NonNullable<BlockProductRatingVariants["size"]>;
  /** The rating in words. `{value}` is the rating and `{max}` its scale. */
  ratingLabel?: string;
  /** The count in words. `{count}` is the number. */
  reviewsLabel?: string;
  /** Where the rating leads, such as the reviews. With it, the rating is a link. */
  href?: string;
  /** The block's `link` snippet, for a rating that is a link. */
  render?: BlockLinkSnippet;
}

/** OrderSummary's props: an order's sums. */
export interface OrderSummaryProps {
  summary: BlockOrderSummaryData;
}

/** PersonAvatar's props: whose avatar it is. */
export interface PersonAvatarProps {
  person: Pick<BlockPersonData, "name" | "avatar">;
}

/** UnreadCount's props: the number, its words, and the block's own classes. */
export interface UnreadCountProps {
  count: number;
  /** The count in words, such as "Unread: 3". */
  label: string;
  /** The block's own class on the Tag. */
  class: string;
  /** The block's own visually hidden class, on the words. */
  srClass: string;
}
