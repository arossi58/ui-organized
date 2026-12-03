/**
 * Pricing's price lookup, shared by every adapter.
 *
 * Blocks do no currency maths: amounts arrive formatted ("$12", "12 €",
 * "Free"), and all a block does is pick which one a tier shows.
 */

/** The least a price has: the amount to show. */
export interface BlockPriceShape {
  amount: unknown;
}

const isPrice = (value: unknown): value is BlockPriceShape =>
  typeof value === "object" && value !== null && "amount" in value;

/**
 * The price a tier shows in `period`.
 *
 * A tier's `price` is either one price, the same in every period, or a record
 * of prices keyed by period id. A record gives:
 * - its entry for `period`;
 * - its first entry when there is no period (a page with no period switch);
 * - `undefined` when it has no entry for `period`, so the tier shows no price
 *   rather than another period's.
 *
 * A single price is told from a record by its `amount`, unless that `amount`
 * is itself a price, which only a record with a period named "amount" has.
 */
export function resolveTierPrice<P extends BlockPriceShape>(
  price: P | Readonly<Record<string, P>>,
  period?: string,
): P | undefined {
  if (isPrice(price) && !isPrice(price.amount)) return price as P;
  const record = price as Readonly<Record<string, P>>;
  if (period === undefined) return Object.values(record)[0];
  return Object.prototype.hasOwnProperty.call(record, period) ? record[period] : undefined;
}
