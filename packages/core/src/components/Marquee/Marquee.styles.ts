import { cva, type VariantProps } from "class-variance-authority";

export const marqueeStyles = cva("marquee", {
  variants: {
    orientation: {
      horizontal: "marquee--horizontal",
      vertical: "marquee--vertical",
    },
  },
  defaultVariants: {
    orientation: "horizontal",
  },
});

export type MarqueeVariants = VariantProps<typeof marqueeStyles>;

/**
 * The pause control's accessible names, in English, for a caller that passes
 * none of its own. The control swaps one for the other rather than reporting a
 * pressed state, so it always says what pressing it will do.
 */
export const MARQUEE_PAUSE_LABEL = "Pause marquee";
export const MARQUEE_PLAY_LABEL = "Play marquee";
