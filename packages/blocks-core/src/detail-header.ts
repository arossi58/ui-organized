/**
 * DetailHeader: its class recipe, and the few decisions every adapter makes
 * the same way: whether a cover is drawn, and which crumbs are links. The
 * countdown's arithmetic is Banner's (`bannerRemaining`,
 * `BANNER_COUNTDOWN_PARTS`).
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockBreadcrumbData, BlockDetailHeaderLayout } from "./content.js";
import type { BlockAlign } from "./layout.js";

/** Which side of a `split` DetailHeader its media sits on. */
export type BlockDetailHeaderMediaPosition = "start" | "end";

/**
 * A DetailHeader's root, on top of the section classes: how the text and the
 * media are arranged, whether the text centres, which side a `split` puts its
 * media on, and whether there is any media at all.
 */
export const blockDetailHeaderStyles = cva("block-detail-header", {
  variants: {
    layout: {
      stacked: "block-detail-header--stacked",
      split: "block-detail-header--split",
      cover: "block-detail-header--cover",
    } satisfies Record<BlockDetailHeaderLayout, string>,
    align: {
      start: "block-detail-header--align-start",
      center: "block-detail-header--align-center",
    } satisfies Record<BlockAlign, string>,
    mediaPosition: {
      start: "block-detail-header--media-start",
      end: "block-detail-header--media-end",
    } satisfies Record<BlockDetailHeaderMediaPosition, string>,
    media: {
      true: "block-detail-header--has-media",
      false: "",
    },
  },
  defaultVariants: { layout: "stacked", align: "start", mediaPosition: "end", media: false },
});

export type BlockDetailHeaderVariants = VariantProps<typeof blockDetailHeaderStyles>;

/**
 * The mode a cover's text takes, as the `data-theme` attribute on the text's
 * own element: always dark, so the text is light on the scrim whatever the
 * page's mode and the section's tone are.
 */
export const DETAIL_HEADER_COVER_THEME = "dark";

/**
 * Whether the text is laid over the media: the layout is `cover` and there is
 * media to lay it over. A cover without media is plain text on the section's
 * own surface, in the section's own colours.
 */
export function detailHeaderIsCover(
  layout: BlockDetailHeaderLayout | undefined,
  hasMedia: boolean,
): boolean {
  return layout === "cover" && hasMedia;
}

/** How one crumb of a DetailHeader's trail is drawn. */
export type DetailHeaderCrumbKind = "link" | "text" | "current";

/**
 * How the crumb at `index` is drawn. The last is the current page, as text
 * with `aria-current="page"`, even when it has an `href`. Any other is a link
 * when it has somewhere to go (`linked`: an `href`, or an adapter's own router
 * link), and plain text when it doesn't.
 */
export function detailHeaderCrumbKind(
  index: number,
  count: number,
  linked: boolean,
): DetailHeaderCrumbKind {
  if (index === count - 1) return "current";
  return linked ? "link" : "text";
}

/** The key a crumb renders under: its id, else its position. */
export function detailHeaderCrumbKey(
  crumb: Pick<BlockBreadcrumbData, "id">,
  index: number,
): string {
  return crumb.id ?? String(index);
}
