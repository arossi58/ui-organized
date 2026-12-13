import { Component } from "@angular/core";
import { UioProductCard, UioProductCardActions } from "@ui-organized/angular-blocks";
import { PRODUCT_LABELS } from "@ui-organized/blocks-core";
// The stars resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`): see block-slots.ts. `as` is the host element: the
 * attribute goes on another host. `class` is the caller's own class on it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioProductCard, UioProductCardActions],
  template: `
    @if (p["as"] === "li") {
      <li
        uioProductCard
        [class]="p['class'] ?? ''"
        [product]="p['product']"
        [layout]="p['layout'] ?? 'stacked'"
        [aspectRatio]="p['aspectRatio'] ?? 'square'"
        [headingLevel]="p['headingLevel'] ?? 3"
        [addLabel]="p['addLabel']"
        [unavailableLabel]="p['unavailableLabel']"
        [adding]="p['adding'] ?? false"
        [ratingLabel]="p['ratingLabel'] ?? labels.rating"
        [reviewsLabel]="p['reviewsLabel'] ?? labels.reviews"
        [compareAtLabel]="p['compareAtLabel'] ?? labels.compareAt"
        [priceLabel]="p['priceLabel'] ?? labels.price"
      >
        @if (s["actions"] != null) {
          <div uioProductCardActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
      </li>
    } @else {
      <article
        uioProductCard
        [class]="p['class'] ?? ''"
        [product]="p['product']"
        [layout]="p['layout'] ?? 'stacked'"
        [aspectRatio]="p['aspectRatio'] ?? 'square'"
        [headingLevel]="p['headingLevel'] ?? 3"
        [addLabel]="p['addLabel']"
        [unavailableLabel]="p['unavailableLabel']"
        [adding]="p['adding'] ?? false"
        [ratingLabel]="p['ratingLabel'] ?? labels.rating"
        [reviewsLabel]="p['reviewsLabel'] ?? labels.reviews"
        [compareAtLabel]="p['compareAtLabel'] ?? labels.compareAt"
        [priceLabel]="p['priceLabel'] ?? labels.price"
      >
        @if (s["actions"] != null) {
          <div uioProductCardActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
      </article>
    }
  `,
})
export class ProductCardFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = PRODUCT_LABELS;
}
