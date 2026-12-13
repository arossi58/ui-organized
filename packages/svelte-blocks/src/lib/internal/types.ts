import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type { ButtonProps, TimerProps } from "@ui-organized/svelte";
import type {
  BlockAlign,
  BlockCountdownData,
  BlockEntryLayout,
  BlockImageData,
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
  eyebrow?: string;
  description?: string;
  actions?: Snippet;
  align?: BlockAlign;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** BlockCountdown's props: when it ends, the block's own classes, and how its Timer is drawn. */
export interface BlockCountdownProps {
  /** When it ends, and the units it shows. */
  countdown: BlockCountdownData;
  /** The block's own class for the wrapper, such as `block-banner__countdown`. */
  class: string;
  /** The block's own class for the invisible Timer that holds the place before mount. */
  placeholderClass: string;
  /** How the block draws its Timer, the placeholder and the running one alike. */
  size?: TimerProps["size"];
  variant?: TimerProps["variant"];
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
