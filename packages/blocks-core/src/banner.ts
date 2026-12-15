/**
 * Banner: its class recipe. Its countdown is the shared one (`countdown.ts`).
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockBannerVariant } from "./showcase.js";

/**
 * A Banner's root: how it sits on the page, its surface, and whether it has a
 * dismiss button.
 *
 * Not a section, so it carries no section classes. `tone` takes `brand` on
 * top of a section's four: the brand fill with its own label colour, the
 * usual announcement bar. `inverse` also needs `blockToneAttributes`, as a
 * section's does.
 */
export const blockBannerStyles = cva("block-banner", {
  variants: {
    variant: {
      bar: "block-banner--bar",
      floating: "block-banner--floating",
      card: "block-banner--card",
    } satisfies Record<BlockBannerVariant, string>,
    tone: {
      default: "block-banner--tone-default",
      subtle: "block-banner--tone-subtle",
      inverse: "block-banner--tone-inverse",
      none: "block-banner--tone-none",
      brand: "block-banner--tone-brand",
    },
    dismissible: {
      true: "block-banner--dismissible",
      false: "",
    },
  },
  defaultVariants: { variant: "bar", tone: "default", dismissible: false },
});

export type BlockBannerVariants = VariantProps<typeof blockBannerStyles>;

// The countdown's units and arithmetic, under the names the three ports'
// Banners import. They are the shared countdown's (`countdown.ts`).
export {
  COUNTDOWN_PARTS as BANNER_COUNTDOWN_PARTS,
  countdownRemaining as bannerRemaining,
} from "./countdown.js";
