import { Component } from "@angular/core";
import {
  UioProductHeader,
  UioProductHeaderActions,
  UioProductHeaderContent,
  UioProductHeaderDetails,
} from "@ui-organized/angular-blocks";
import { PRODUCT_LABELS, PRODUCT_MAX_QUANTITY } from "@ui-organized/blocks-core";
// The stars, the Carousel's arrows and the steppers resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `details`, `children`): see block-slots.ts. React's
 * `children` is the `uioProductHeaderContent` slot. `selection` and `quantity`
 * are bound one way where a case sets them. `aria-label` goes on the host,
 * where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioProductHeader,
    UioProductHeaderActions,
    UioProductHeaderContent,
    UioProductHeaderDetails,
  ],
  template: `
    <section
      uioProductHeader
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 1"
      [images]="p['images'] ?? []"
      [galleryLabel]="p['galleryLabel'] ?? 'Product images'"
      [imageLabel]="p['imageLabel'] ?? 'Show image {index} of {count}'"
      [mediaPosition]="p['mediaPosition'] ?? 'start'"
      [price]="p['price']"
      [rating]="p['rating']"
      [ratingHref]="p['ratingHref']"
      [badges]="p['badges'] ?? []"
      [stock]="p['stock']"
      [unavailable]="p['unavailable'] ?? false"
      [unavailableLabel]="p['unavailableLabel']"
      [options]="p['options'] ?? []"
      [selection]="p['selection']"
      [defaultSelection]="p['defaultSelection']"
      [quantity]="p['quantity']"
      [defaultQuantity]="p['defaultQuantity'] ?? 1"
      [maxQuantity]="p['maxQuantity'] ?? maxQuantity"
      [showQuantity]="p['showQuantity'] ?? true"
      [quantityLabel]="p['quantityLabel']"
      [addLabel]="p['addLabel']"
      [adding]="p['adding'] ?? false"
      [ratingLabel]="p['ratingLabel'] ?? labels.rating"
      [reviewsLabel]="p['reviewsLabel'] ?? labels.reviews"
      [compareAtLabel]="p['compareAtLabel'] ?? labels.compareAt"
      [priceLabel]="p['priceLabel'] ?? labels.price"
      [tone]="p['tone'] ?? 'default'"
      [padding]="p['padding'] ?? 'md'"
      [width]="p['width'] ?? 'lg'"
    >
      @if (s["actions"] != null) {
        <div uioProductHeaderActions class="parity-slot" data-slot="actions">
          {{ s["actions"] }}
        </div>
      }
      @if (s["details"] != null) {
        <div uioProductHeaderDetails class="parity-slot" data-slot="details">
          {{ s["details"] }}
        </div>
      }
      @if (s["children"] != null) {
        <div uioProductHeaderContent class="parity-slot" data-slot="children">
          {{ s["children"] }}
        </div>
      }
    </section>
  `,
})
export class ProductHeaderFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = PRODUCT_LABELS;
  protected readonly maxQuantity = PRODUCT_MAX_QUANTITY;
}
