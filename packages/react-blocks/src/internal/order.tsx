import type { ReactElement, ReactNode } from "react";
import {
  blockOrderSummaryRowStyles,
  blockOrderSummaryStyles,
  cartPriceLabels,
  type BlockCartLineData,
  type BlockOrderSummaryData,
  type BlockSummaryRowData,
} from "@ui-organized/blocks-core";

/**
 * A commerce price. Reached through a line, because the package's own
 * `BlockPriceData` export is Pricing's shape of the same name.
 */
type OrderPrice = BlockCartLineData["price"];

function Row({ row, total }: { row: BlockSummaryRowData; total?: boolean }): ReactElement {
  return (
    <div className={blockOrderSummaryRowStyles({ total })}>
      <dt className="block-order-summary__label">
        {row.label}
        {row.detail != null && <span className="block-order-summary__detail">{row.detail}</span>}
      </dt>
      <dd className="block-order-summary__value">{row.value}</dd>
    </div>
  );
}

/**
 * An order's sums, which Cart and Checkout share: a `<dl>` with a row per
 * sum, then the total, drawn heavier. Every amount is the caller's text.
 */
export function OrderSummary({ summary }: { summary: BlockOrderSummaryData }): ReactElement {
  return (
    <dl className={blockOrderSummaryStyles()}>
      {(summary.rows ?? []).map((row, index) => (
        <Row key={`${index}-${row.label}`} row={row} />
      ))}
      <Row row={summary.total} total />
    </dl>
  );
}

/**
 * A price as Cart and Checkout draw it, for inside the element that holds it.
 * Reduced, the old price is struck through and each number is read in words
 * ("Was £30.00", "Now £24.00"), since a struck-through number alone says
 * nothing to a screen reader.
 */
export function orderPrice(
  price: OrderPrice,
  labels: { compareAtLabel?: string; priceLabel?: string },
): ReactNode {
  const words = cartPriceLabels(price, labels);
  return (
    <>
      {words != null && (
        <s className="block-cart__compare-at">
          <span className="block-cart__sr">{words.compareAt}</span>
          <span aria-hidden="true">{price.compareAt}</span>
        </s>
      )}
      <span className="block-cart__amount">
        {words != null ? (
          <>
            <span className="block-cart__sr">{words.amount}</span>
            <span aria-hidden="true">{price.amount}</span>
          </>
        ) : (
          price.amount
        )}
      </span>
      {price.note != null && <span className="block-cart__price-note">{price.note}</span>}
    </>
  );
}
