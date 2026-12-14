import type { Snippet } from "svelte";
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
