import { Component } from "@angular/core";
import { UioCookieConsent, UioCookieConsentMessage } from "@ui-organized/angular-blocks";
// The preferences dialog's close glyph, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`message` only): see block-slots.ts. `aria-label` goes on the host,
 * where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioCookieConsent, UioCookieConsentMessage],
  template: `
    <div
      uioCookieConsent
      [attr.aria-label]="p['aria-label']"
      [variant]="p['variant'] ?? 'banner'"
      [defaultOpen]="p['defaultOpen'] ?? true"
      [title]="p['title']"
      [categories]="p['categories']"
      [defaultConsent]="p['defaultConsent']"
      [acceptLabel]="p['acceptLabel']"
      [rejectLabel]="p['rejectLabel']"
      [customizeLabel]="p['customizeLabel']"
      [saveLabel]="p['saveLabel']"
      [preferencesTitle]="p['preferencesTitle']"
      [regionLabel]="p['regionLabel'] ?? 'Cookie consent'"
    >
      @if (s["message"] != null) {
        <div uioCookieConsentMessage class="parity-slot" data-slot="message">
          {{ s["message"] }}
        </div>
      }
    </div>
  `,
})
export class CookieConsentFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
