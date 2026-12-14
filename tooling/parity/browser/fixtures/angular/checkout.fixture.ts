import { Component, signal } from "@angular/core";
import {
  UioCheckout,
  UioCheckoutActions,
  UioCheckoutErrorMessage,
  UioCheckoutSectionContent,
  UioCheckoutSummaryNote,
  UioCheckoutTerms,
} from "@ui-organized/angular-blocks";
import { CART_LABELS, CHECKOUT_LABELS } from "@ui-organized/blocks-core";
// The Select's chevron and the radio cards' marks resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `summaryNote`, `terms`, `errorMessage`): see
 * block-slots.ts. The sections reach the block with their `content` string on
 * them, and the section-content template renders it as the `item-content`
 * slot for the sections that have it. `respond` is the fixture's
 * (blockCheckout.ts): it plays the caller, setting `status` when the block
 * emits `checkoutSubmit`. `values` is bound one way where a case sets it.
 * `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioCheckout,
    UioCheckoutActions,
    UioCheckoutErrorMessage,
    UioCheckoutSectionContent,
    UioCheckoutSummaryNote,
    UioCheckoutTerms,
  ],
  template: `
    <section
      uioCheckout
      [attr.aria-label]="p['aria-label']"
      [layout]="p['layout'] ?? 'split'"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 1"
      [sections]="p['sections']"
      [values]="p['values']"
      [defaultValues]="p['defaultValues']"
      [errors]="p['errors']"
      [messages]="p['messages']"
      [lines]="p['lines']"
      [summary]="p['summary']"
      [summaryTitle]="p['summaryTitle']"
      [submitLabel]="p['submitLabel']"
      [status]="status()"
      [lineQuantityLabel]="p['lineQuantityLabel'] ?? labels.lineQuantity"
      [choiceLabel]="p['choiceLabel'] ?? labels.choice"
      [compareAtLabel]="p['compareAtLabel'] ?? cartLabels.compareAt"
      [priceLabel]="p['priceLabel'] ?? cartLabels.price"
      [tone]="p['tone'] ?? 'default'"
      (checkoutSubmit)="respond()"
    >
      <ng-template uioCheckoutSectionContent let-section>
        <div class="parity-slot" data-slot="item-content">{{ section.content }}</div>
      </ng-template>
      @if (s["actions"] != null) {
        <div uioCheckoutActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["summaryNote"] != null) {
        <div uioCheckoutSummaryNote class="parity-slot" data-slot="summaryNote">
          {{ s["summaryNote"] }}
        </div>
      }
      @if (s["terms"] != null) {
        <div uioCheckoutTerms class="parity-slot" data-slot="terms">{{ s["terms"] }}</div>
      }
      @if (s["errorMessage"] != null) {
        <div uioCheckoutErrorMessage class="parity-slot" data-slot="errorMessage">
          {{ s["errorMessage"] }}
        </div>
      }
    </section>
  `,
})
export class CheckoutFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = CHECKOUT_LABELS;
  protected readonly cartLabels = CART_LABELS;

  protected readonly status = signal<"idle" | "submitting" | "error">(this.p["status"] ?? "idle");

  protected respond(): void {
    const answer = this.p["respond"];
    if (answer) this.status.set(answer);
  }
}
