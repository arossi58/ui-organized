import type { ReactElement, ReactNode } from "react";
import type { BlockTestimonialsColumns, BlockTestimonialsVariant } from "@ui-organized/blocks-core";
import type { BlockAlign, BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** Who said it. */
export interface TestimonialAuthor {
  /** Their name, shown beside the avatar and used for its initials. */
  name: string;
  /** Their role, company or where they are, such as "Head of design, Ottermill". */
  description?: ReactNode;
  /** A photo, as an image URL. Without one, the avatar shows their initials. */
  avatar?: string;
}

/** One quote in a Testimonials block. */
export interface TestimonialItem {
  /** A stable key. Defaults to the author's name. */
  id?: string;
  /** What they said. A string is set as one paragraph; pass elements for more. */
  quote: ReactNode;
  /** Who said it, drawn as an AvatarLabel under the quote. */
  author: TestimonialAuthor;
  /**
   * Stars out of the block's `ratingMax`, drawn above the quote and read out
   * in words. Rounded to a whole star.
   */
  rating?: number;
  /**
   * Their company's logo, above the quote. Give an image an empty `alt` when
   * `author.description` already names the company.
   */
  logo?: ReactNode;
}

export interface TestimonialsProps extends BlockSectionProps, BlockHeadingProps {
  /** The quotes, in reading order. */
  items: TestimonialItem[];
  /**
   * `grid` puts each quote in a card, in rows. `carousel` shows `perSlide` at
   * a time, with buttons and dots to move between them. `marquee` scrolls the
   * cards in one row, with a button to pause it. `featured` sets each quote
   * large, with no card, for one or two that carry the page. Defaults to `grid`.
   */
  variant?: BlockTestimonialsVariant;
  /**
   * Whether the heading, and a featured quote, centre or start at the edge.
   * Quotes in cards always start at the edge. Defaults to `center`.
   */
  align?: BlockAlign;
  /**
   * The grid's columns at its widest: one at first, two from md, and three
   * from lg when set. Defaults to two for up to two quotes or for four, and
   * three otherwise.
   */
  columns?: BlockTestimonialsColumns;
  /**
   * A carousel's quotes to a slide. One is set large, as `featured` is; two or
   * three are cards, side by side from md (three from lg) and stacked
   * narrower. Defaults to 1.
   */
  perSlide?: 1 | 2 | 3;
  /** The most stars a rating has. Defaults to 5. */
  ratingMax?: number;
  /**
   * The rating in words, which a screen reader hears in place of the stars.
   * Defaults to "Rated 4 out of 5".
   */
  ratingLabel?: (rating: number, max: number) => string;
  /** What a screen reader calls the carousel. Defaults to "Testimonials". */
  label?: string;
  /** A marquee's speed, in pixels a second. Defaults to 30. */
  speed?: number;
  /** The marquee's pause button, while it moves. Defaults to "Pause testimonials". */
  pauseLabel?: string;
  /** The marquee's button, while it is paused. Defaults to "Play testimonials". */
  playLabel?: string;
  /** Content under the quotes, such as a link to every review. */
  footer?: ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
