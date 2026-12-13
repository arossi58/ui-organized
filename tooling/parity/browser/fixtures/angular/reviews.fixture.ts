import { Component } from "@angular/core";
import {
  UioReviews,
  UioReviewsAction,
  UioReviewsActions,
  UioReviewsFooter,
  UioReviewsNoReviews,
} from "@ui-organized/angular-blocks";
// The stars are a glyph, drawn from the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `action`, `footer`, `noReviews`): see block-slots.ts.
 * `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioReviews, UioReviewsAction, UioReviewsActions, UioReviewsFooter, UioReviewsNoReviews],
  template: `
    <section
      uioReviews
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [summary]="p['summary']"
      [reviews]="p['reviews']"
      [layout]="p['layout'] ?? 'stacked'"
      [max]="p['max'] ?? 5"
      [summaryLabel]="p['summaryLabel']"
      [ratingLabel]="p['ratingLabel'] ?? '{rating} out of {max} stars'"
      [distributionLabel]="p['distributionLabel'] ?? '{stars} stars'"
      [align]="p['align'] ?? 'center'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioReviewsActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["action"] != null) {
        <div uioReviewsAction class="parity-slot" data-slot="action">{{ s["action"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioReviewsFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
      @if (s["noReviews"] != null) {
        <div uioReviewsNoReviews class="parity-slot" data-slot="noReviews">
          {{ s["noReviews"] }}
        </div>
      }
    </section>
  `,
})
export class ReviewsFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
