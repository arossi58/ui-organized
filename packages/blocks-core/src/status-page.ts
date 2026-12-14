/**
 * StatusPage: its class recipe, and what each status looks and sounds like.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockAlign } from "./layout.js";
import type { BlockButtonIntent } from "./data.js";
import type { BlockStatusPageLayout, BlockStatusPageStatus } from "./forms.js";

/**
 * A StatusPage's root, on top of the section classes: how it arranges itself,
 * what it reports, and whether its text centres or starts at the edge.
 */
export const blockStatusPageStyles = cva("block-status-page", {
  variants: {
    layout: {
      centered: "block-status-page--centered",
      split: "block-status-page--split",
    } satisfies Record<BlockStatusPageLayout, string>,
    status: {
      "not-found": "block-status-page--not-found",
      error: "block-status-page--error",
      success: "block-status-page--success",
      maintenance: "block-status-page--maintenance",
    } satisfies Record<BlockStatusPageStatus, string>,
    align: {
      start: "block-status-page--align-start",
      center: "block-status-page--align-center",
    } satisfies Record<BlockAlign, string>,
  },
  defaultVariants: { layout: "centered", status: "not-found", align: "center" },
});

export type BlockStatusPageVariants = VariantProps<typeof blockStatusPageStyles>;

/** What a status draws: one of the libraries' own system glyphs, and a FeaturedIcon colour. */
export interface BlockStatusPageIcon {
  /** A system glyph every library's icon adapter has. */
  glyph: "search" | "alert-circle" | "check-circle" | "settings";
  /** The FeaturedIcon's `variant`. */
  color: "neutral" | "error" | "success" | "caution";
}

/**
 * Each status's icon, unless the block is given its own, and the colour its
 * FeaturedIcon takes either way: a search that found nothing, an error, a
 * check, and work in progress.
 */
export const STATUS_PAGE_ICONS: Readonly<Record<BlockStatusPageStatus, BlockStatusPageIcon>> = {
  "not-found": { glyph: "search", color: "neutral" },
  error: { glyph: "alert-circle", color: "error" },
  success: { glyph: "check-circle", color: "success" },
  maintenance: { glyph: "settings", color: "caution" },
};

/**
 * How a status is announced, as the root's `role`: a failure interrupts
 * (`alert`), a success is read when the reader is idle (`status`), and a page
 * that wasn't found or is down for maintenance is just a page (no role).
 */
export function statusPageRole(status: BlockStatusPageStatus): "alert" | "status" | undefined {
  if (status === "error") return "alert";
  if (status === "success") return "status";
  return undefined;
}

/**
 * Where the text sits when the block isn't told: centred in one column, and
 * at the start edge beside its media.
 */
export function statusPageAlign(
  layout: BlockStatusPageLayout,
  align?: BlockAlign | null,
): BlockAlign {
  return align ?? (layout === "split" ? "start" : "center");
}

/**
 * An action's Button intent: its own, or `primary` for the first and
 * `secondary` for the rest.
 */
export function statusPageActionIntent(
  action: { intent?: BlockButtonIntent },
  index: number,
): BlockButtonIntent {
  return action.intent ?? (index === 0 ? "primary" : "secondary");
}
