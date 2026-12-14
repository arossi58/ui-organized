import { Component } from "@angular/core";
import {
  UioProductGrid,
  UioProductGridActions,
  UioProductGridFooter,
  UioProductGridNoProducts,
  UioProductGridProductActions,
  UioProductGridToolbar,
} from "@ui-organized/angular-blocks";
import { PRODUCT_LABELS } from "@ui-organized/blocks-core";
// The stars and the Select's chevron resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `toolbar`, `noProducts`, `footer`): see block-slots.ts.
 * The products reach the block with their `actions` string on them, and the
 * product-actions template renders it as the `item-actions` slot for the
 * products that have it. `aria-label` goes on the host, where the block reads
 * it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioProductGrid,
    UioProductGridActions,
    UioProductGridFooter,
    UioProductGridNoProducts,
    UioProductGridProductActions,
    UioProductGridToolbar,
  ],
  template: `
    <section
      uioProductGrid
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [products]="p['products']"
      [variant]="p['variant'] ?? 'grid'"
      [columns]="p['columns']"
      [aspectRatio]="p['aspectRatio'] ?? 'square'"
      [addLabel]="p['addLabel']"
      [unavailableLabel]="p['unavailableLabel']"
      [addingId]="p['addingId']"
      [sort]="p['sort']"
      [sortValue]="p['sortValue']"
      [defaultSortValue]="p['defaultSortValue']"
      [countLabel]="p['countLabel']"
      [announceCount]="p['announceCount'] ?? false"
      [ratingLabel]="p['ratingLabel'] ?? labels.rating"
      [reviewsLabel]="p['reviewsLabel'] ?? labels.reviews"
      [compareAtLabel]="p['compareAtLabel'] ?? labels.compareAt"
      [priceLabel]="p['priceLabel'] ?? labels.price"
      [tone]="p['tone'] ?? 'default'"
      [padding]="p['padding'] ?? 'md'"
      [width]="p['width'] ?? 'lg'"
    >
      <ng-template uioProductGridProductActions let-product>
        <div class="parity-slot" data-slot="item-actions">{{ product.actions }}</div>
      </ng-template>
      @if (s["actions"] != null) {
        <div uioProductGridActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["toolbar"] != null) {
        <div uioProductGridToolbar class="parity-slot" data-slot="toolbar">{{ s["toolbar"] }}</div>
      }
      @if (s["noProducts"] != null) {
        <div uioProductGridNoProducts class="parity-slot" data-slot="noProducts">
          {{ s["noProducts"] }}
        </div>
      }
      @if (s["footer"] != null) {
        <div uioProductGridFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class ProductGridFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = PRODUCT_LABELS;
}
