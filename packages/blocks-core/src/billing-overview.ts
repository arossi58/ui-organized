/**
 * BillingOverview: an account's plan, what it has used, how it pays and what
 * is due.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/billing-overview.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockUsageMeterData } from "./app.js";
import { blockHeadingLevelBelow, type BlockHeadingLevel } from "./shared.js";

/** How many columns a BillingOverview's cards sit in at their widest. */
export type BlockBillingColumns = 1 | 2;

/**
 * A BillingOverview's root, on top of the section classes: one column of
 * cards, or the plan and usage beside the payment method and the next invoice
 * from 45rem.
 */
export const blockBillingOverviewStyles = cva("block-billing-overview", {
  variants: {
    columns: {
      1: "block-billing-overview--cols-1",
      2: "block-billing-overview--cols-2",
    } satisfies Record<BlockBillingColumns, string>,
  },
  defaultVariants: { columns: 2 },
});

export type BlockBillingOverviewVariants = VariantProps<typeof blockBillingOverviewStyles>;

/**
 * The columns a BillingOverview lays out: its own `columns`, or one when there
 * is nothing for the second column (no payment method and no next invoice), so
 * the plan never sits beside an empty half.
 */
export function billingColumns(
  columns: BlockBillingColumns | undefined,
  hasAside: boolean,
): BlockBillingColumns {
  return hasAside ? (columns ?? 2) : 1;
}

/**
 * The heading level of a card's title: one under the block's title when it
 * has one, and the block's own level when it doesn't. Never past 6.
 */
export function billingCardHeadingLevel(
  headingLevel: BlockHeadingLevel,
  hasTitle: boolean,
): BlockHeadingLevel {
  return blockHeadingLevelBelow(headingLevel, hasTitle);
}

/** A usage meter's key in a list: its `id`, or its label. */
export function usageMeterKey(meter: Pick<BlockUsageMeterData, "id" | "label">): string {
  return meter.id ?? meter.label;
}

/**
 * How full a usage meter is drawn, as a whole number from 0 to 100, or `null`
 * when it has no allowance to measure against (no `max`, or one that isn't a
 * positive number): then only its text is shown.
 *
 * A whole number, because the library's Meter reads its value out through the
 * reader's own number format, and a fraction's separator would differ between
 * the server and the browser. Anything used shows: a value above zero is never
 * rounded down to an empty track, and one short of the allowance never up to a
 * full one.
 */
export function usageMeterPercent(
  meter: Pick<BlockUsageMeterData, "value" | "max">,
): number | null {
  const { value, max } = meter;
  if (max == null || !Number.isFinite(max) || max <= 0) return null;
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value >= max) return 100;
  return Math.min(99, Math.max(1, Math.round((value / max) * 100)));
}

/**
 * The colour a usage meter is drawn in, as the library Meter's `variant`:
 * `warning` (the caution colour) at or over its allowance, `default` under it
 * or without one.
 */
export function usageMeterTone(
  meter: Pick<BlockUsageMeterData, "value" | "max">,
): "default" | "warning" {
  return usageMeterPercent(meter) === 100 ? "warning" : "default";
}
