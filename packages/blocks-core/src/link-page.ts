/**
 * LinkPage: a "link in bio" page's class recipe, and its items' keys.
 *
 * The markup each adapter renders is written out at the top of
 * `styles/link-page.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockTone } from "./layout.js";
import type { BlockLinkPageItemData } from "./content.js";

/**
 * A LinkPage's root. Not a section, so it carries no section classes: its
 * surface is its own `tone` (a section's four; `inverse` also needs
 * `blockToneAttributes`, as a section's does), and `fill` makes it at least as
 * tall as the window, for a page that has nothing else on it.
 */
export const blockLinkPageStyles = cva("block-link-page", {
  variants: {
    tone: {
      default: "block-link-page--tone-default",
      subtle: "block-link-page--tone-subtle",
      inverse: "block-link-page--tone-inverse",
      none: "block-link-page--tone-none",
    } satisfies Record<BlockTone, string>,
    fill: {
      true: "block-link-page--fill",
      false: "",
    },
  },
  defaultVariants: { tone: "default", fill: true },
});

export type BlockLinkPageVariants = VariantProps<typeof blockLinkPageStyles>;

/** A stacked link's key in the list: its `id`, or its label. */
export function linkPageItemKey(link: Pick<BlockLinkPageItemData, "id" | "label">): string {
  return link.id ?? link.label;
}

/**
 * The library Button `intent` a stacked link is drawn in: `primary` for the
 * one marked `featured`, `secondary` for the rest.
 */
export function linkPageItemIntent(
  link: Pick<BlockLinkPageItemData, "featured">,
): "primary" | "secondary" {
  return link.featured ? "primary" : "secondary";
}
