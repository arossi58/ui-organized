import { Component } from "@angular/core";
import {
  UioTestimonials,
  UioTestimonialsActions,
  UioTestimonialsFooter,
  UioTestimonialsItemLogo,
} from "@ui-organized/angular-blocks";
// The stars, the carousel's arrows and the marquee's button are glyphs, drawn
// from the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots`: see block-slots.ts. An item's `logo` string is the `item-logo`
 * slot, which the block draws only for the items that have one. `aria-label`
 * goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioTestimonials,
    UioTestimonialsActions,
    UioTestimonialsFooter,
    UioTestimonialsItemLogo,
  ],
  template: `
    <section
      uioTestimonials
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [items]="p['items']"
      [variant]="p['variant'] ?? 'grid'"
      [align]="p['align'] ?? 'center'"
      [columns]="p['columns']"
      [perSlide]="p['perSlide'] ?? 1"
      [ratingMax]="p['ratingMax'] ?? 5"
      [label]="p['label'] ?? 'Testimonials'"
      [pauseLabel]="p['pauseLabel'] ?? 'Pause testimonials'"
      [playLabel]="p['playLabel'] ?? 'Play testimonials'"
      [tone]="p['tone'] ?? 'default'"
    >
      <ng-template uioTestimonialsItemLogo let-item>
        <div class="parity-slot" data-slot="item-logo">{{ item.logo }}</div>
      </ng-template>
      @if (s["actions"] != null) {
        <div uioTestimonialsActions class="parity-slot" data-slot="actions">
          {{ s["actions"] }}
        </div>
      }
      @if (s["footer"] != null) {
        <div uioTestimonialsFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class TestimonialsFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
