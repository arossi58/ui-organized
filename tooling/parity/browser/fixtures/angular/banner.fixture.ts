import { Component } from "@angular/core";
import { UioBanner } from "@ui-organized/angular-blocks";
// The icon is a name, resolved through the stub icon set; so is the dismiss glyph.
import "./icons.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** No slots. `aria-label` goes on the host, where the block reads it. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioBanner],
  template: `
    <div
      uioBanner
      [attr.aria-label]="p['aria-label']"
      [variant]="p['variant'] ?? 'bar'"
      [tone]="p['tone'] ?? 'default'"
      [title]="p['title']"
      [message]="p['message']"
      [icon]="p['icon']"
      [action]="p['action']"
      [dismissible]="p['dismissible'] ?? false"
      [dismissLabel]="p['dismissLabel'] ?? 'Dismiss'"
      [countdown]="p['countdown']"
      [width]="p['width'] ?? 'lg'"
      [headingLevel]="p['headingLevel'] ?? 2"
      [regionLabel]="p['regionLabel'] ?? 'Announcement'"
    ></div>
  `,
})
export class BannerFixture {
  protected readonly p = parityProps();
}
