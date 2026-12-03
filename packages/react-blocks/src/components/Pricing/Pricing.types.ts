import type { ReactElement, ReactNode } from "react";
import type { ButtonProps } from "@ui-organized/react";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/**
 * A price as you want it shown. The block does no currency maths: format the
 * amount yourself, with `Intl.NumberFormat` or your billing system's strings.
 */
export interface PricingPrice {
  /** The amount, formatted: "$12", "12 €", "Free". */
  amount: ReactNode;
  /** What the amount is for, beside it: "/ month", "per seat a month". */
  unit?: ReactNode;
  /** A line under the price, such as "Billed yearly" or "Then $20 a month". */
  note?: ReactNode;
}

/** A billing period the visitor can switch to, such as monthly or yearly. */
export interface PricingPeriod {
  /** The key each tier's `price` record uses for this period. */
  id: string;
  /** The segment's label. */
  label: ReactNode;
  /** A short note beside the switch while this period is chosen, such as "Save 20%". */
  badge?: ReactNode;
}

/** The button at a tier's foot. */
export type PricingAction = BlockLink & {
  /** Defaults to `primary` on the highlighted tier and `secondary` on the rest. */
  intent?: ButtonProps["intent"];
};

/** One plan. */
export interface PricingTier {
  /** A stable key, and what `onTierSelect` reports. */
  id: string;
  /** The plan's name, a heading one level below the section's title. */
  name: ReactNode;
  /** A sentence on who the plan is for. */
  description?: ReactNode;
  /**
   * One price for every period, or a price per period keyed by `PricingPeriod`
   * id. A tier with no price for the chosen period shows none.
   */
  price: PricingPrice | Record<string, PricingPrice>;
  /** What the plan includes, each beside a check. */
  features?: ReactNode[];
  /** The tier's button. */
  action: PricingAction;
  /** Raises the tier's card and makes its button primary. Mark one tier at most. */
  highlighted?: boolean;
  /** A short label beside the name, such as "Most popular". */
  badge?: ReactNode;
}

export interface PricingProps extends BlockSectionProps, BlockHeadingProps {
  /** The plans, in reading order: one column each, up to four. */
  tiers: PricingTier[];
  /**
   * The billing periods. With two or more, a switch above the tiers chooses
   * between them and each tier shows that period's price.
   */
  periods?: PricingPeriod[];
  /** The chosen period's id, controlled. */
  period?: string;
  /** The period chosen at first, uncontrolled. Defaults to the first. */
  defaultPeriod?: string;
  /** Called with the period's id when the visitor switches. */
  onPeriodChange?: (period: string) => void;
  /**
   * Called when a tier's button is pressed, with the tier's id and the period
   * chosen then, after the action's own `onClick`.
   */
  onTierSelect?: (tierId: string, period: string | undefined) => void;
  /** The period switch's accessible name. Defaults to "Billing period". */
  periodLabel?: string;
  /** Whether the heading and the switch centre or start at the edge. Defaults to `center`. */
  align?: BlockAlign;
  /** Content under the tiers, such as a note on taxes or a link to compare plans. */
  footer?: ReactNode;
  /** A fallback for tier actions without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
