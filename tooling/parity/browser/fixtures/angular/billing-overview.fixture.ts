import { Component } from "@angular/core";
import {
  UioBillingOverview,
  UioBillingOverviewActions,
  UioBillingOverviewInvoices,
  UioBillingOverviewNotice,
  UioBillingOverviewPaymentActions,
  UioBillingOverviewPlanActions,
} from "@ui-organized/angular-blocks";
// The feature checks and the payment method's icon resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `notice`, `planActions`, `paymentActions`, `invoices`):
 * see block-slots.ts. `as` is the host element: the attribute goes on another
 * host (its one case has no slots). `aria-label` goes on the host, where the
 * block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioBillingOverview,
    UioBillingOverviewActions,
    UioBillingOverviewInvoices,
    UioBillingOverviewNotice,
    UioBillingOverviewPaymentActions,
    UioBillingOverviewPlanActions,
  ],
  template: `
    @if (p["as"] === "div") {
      <div
        uioBillingOverview
        [attr.aria-label]="p['aria-label']"
        [eyebrow]="p['eyebrow']"
        [title]="p['title']"
        [description]="p['description']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [plan]="p['plan']"
        [usage]="p['usage']"
        [usageTitle]="p['usageTitle']"
        [paymentMethod]="p['paymentMethod']"
        [paymentTitle]="p['paymentTitle']"
        [upcoming]="p['upcoming']"
        [invoicesTitle]="p['invoicesTitle']"
        [columns]="p['columns']"
        [tone]="p['tone'] ?? 'default'"
        [padding]="p['padding'] ?? 'none'"
        [width]="p['width'] ?? 'full'"
      ></div>
    } @else {
      <section
        uioBillingOverview
        [attr.aria-label]="p['aria-label']"
        [eyebrow]="p['eyebrow']"
        [title]="p['title']"
        [description]="p['description']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [plan]="p['plan']"
        [usage]="p['usage']"
        [usageTitle]="p['usageTitle']"
        [paymentMethod]="p['paymentMethod']"
        [paymentTitle]="p['paymentTitle']"
        [upcoming]="p['upcoming']"
        [invoicesTitle]="p['invoicesTitle']"
        [columns]="p['columns']"
        [tone]="p['tone'] ?? 'default'"
        [padding]="p['padding'] ?? 'none'"
        [width]="p['width'] ?? 'full'"
      >
        @if (s["actions"] != null) {
          <div uioBillingOverviewActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
        @if (s["notice"] != null) {
          <div uioBillingOverviewNotice class="parity-slot" data-slot="notice">
            {{ s["notice"] }}
          </div>
        }
        @if (s["planActions"] != null) {
          <div uioBillingOverviewPlanActions class="parity-slot" data-slot="planActions">
            {{ s["planActions"] }}
          </div>
        }
        @if (s["paymentActions"] != null) {
          <div uioBillingOverviewPaymentActions class="parity-slot" data-slot="paymentActions">
            {{ s["paymentActions"] }}
          </div>
        }
        @if (s["invoices"] != null) {
          <div uioBillingOverviewInvoices class="parity-slot" data-slot="invoices">
            {{ s["invoices"] }}
          </div>
        }
      </section>
    }
  `,
})
export class BillingOverviewFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
