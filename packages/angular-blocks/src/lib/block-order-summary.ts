import { Component, input } from "@angular/core";
import {
  blockOrderSummaryRowStyles,
  blockOrderSummaryStyles,
  type BlockOrderSummaryData,
} from "@ui-organized/blocks-core";

/**
 * An order's sums, which Cart and Checkout share: a `<dl>` with a row per
 * sum, then the total, drawn heavier. Every amount is the caller's text.
 * Internal: not exported.
 */
@Component({
  selector: "dl[uioBlockOrderSummary]",
  standalone: true,
  template: `
    @for (row of summary().rows ?? []; track $index) {
      <div [class]="rowClass">
        <dt class="block-order-summary__label">
          {{ row.label }}
          @if (row.detail != null) {
            <span class="block-order-summary__detail">{{ row.detail }}</span>
          }
        </dt>
        <dd class="block-order-summary__value">{{ row.value }}</dd>
      </div>
    }
    <div [class]="totalClass">
      <dt class="block-order-summary__label">
        {{ summary().total.label }}
        @if (summary().total.detail != null) {
          <span class="block-order-summary__detail">{{ summary().total.detail }}</span>
        }
      </dt>
      <dd class="block-order-summary__value">{{ summary().total.value }}</dd>
    </div>
  `,
  host: { "[class]": "hostClass" },
})
export class BlockOrderSummary {
  readonly summary = input.required<BlockOrderSummaryData>();

  protected readonly hostClass = blockOrderSummaryStyles();
  protected readonly rowClass = blockOrderSummaryRowStyles({});
  protected readonly totalClass = blockOrderSummaryRowStyles({ total: true });
}
