/**
 * Banner: its class recipe, and the countdown's arithmetic.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockBannerCountdownData, BlockBannerVariant } from "./showcase.js";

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

type CountdownPart = NonNullable<BlockBannerCountdownData["parts"]>[number];

/** The units a countdown shows when it names none: days, hours, minutes and seconds. */
export const BANNER_COUNTDOWN_PARTS: readonly CountdownPart[] = [
  "days",
  "hours",
  "minutes",
  "seconds",
];

/**
 * The milliseconds from `now` until `to`, never less than none.
 *
 * `to` is an ISO 8601 date-time (`Date.parse` reads it) or milliseconds since
 * the epoch, as `BlockBannerCountdownData` says. One that can't be read, or is
 * past, gives 0: the countdown has ended. A fraction of a millisecond is
 * dropped, so the result is a whole number Timer can start from.
 */
export function bannerRemaining(to: string | number, now: number): number {
  const end = typeof to === "number" ? to : Date.parse(to);
  if (!Number.isFinite(end) || !Number.isFinite(now)) return 0;
  return Math.max(Math.floor(end - now), 0);
}
