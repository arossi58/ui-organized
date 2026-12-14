import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type { ButtonProps } from "@ui-organized/svelte";
import type { BlockAlign } from "@ui-organized/blocks-core";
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
