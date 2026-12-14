import type { ReactElement } from "react";
import {
  blockOrderSummaryRowStyles,
  blockOrderSummaryStyles,
  type BlockOrderSummaryData,
  type BlockSummaryRowData,
} from "@ui-organized/blocks-core";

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
