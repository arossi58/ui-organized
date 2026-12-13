import { Component } from "@angular/core";
import { UioFAQ, UioFAQActions, UioFAQFooter } from "@ui-organized/angular-blocks";
// The triggers' chevrons are glyphs, drawn from the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots`: see block-slots.ts. `open` is bound one way where a case sets it,
 * as React's controlled `open` without `onOpenChange`, and `aria-label` goes
 * on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioFAQ, UioFAQActions, UioFAQFooter],
  template: `
    <section
      uioFAQ
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [items]="p['items']"
      [layout]="p['layout'] ?? 'stacked'"
      [multiple]="p['multiple'] ?? true"
      [open]="p['open']"
      [defaultOpen]="p['defaultOpen']"
      [accordionVariant]="p['accordionVariant'] ?? 'default'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioFAQActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioFAQFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class FAQFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
