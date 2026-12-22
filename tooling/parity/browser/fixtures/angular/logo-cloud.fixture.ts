import { Component } from "@angular/core";
import { UioLogoCloud, UioLogoCloudItemLogo } from "@ui-organized/angular-blocks";
// The marquee's pause button is a glyph, drawn from the stub icon set.
import "./icons.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * Each logo's `logo` string is the `item-logo` slot, drawn by the item-logo
 * template for every logo. With `asData` there is no template, and the block
 * draws the string itself. `aria-label` goes on the host, where the block
 * reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioLogoCloud, UioLogoCloudItemLogo],
  template: `
    <section
      uioLogoCloud
      [attr.aria-label]="p['aria-label']"
      [title]="p['title']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [logos]="p['logos']"
      [variant]="p['variant'] ?? 'grid'"
      [align]="p['align'] ?? 'center'"
      [columns]="p['columns']"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (!p["asData"]) {
        <ng-template uioLogoCloudItemLogo let-item>
          <div class="parity-slot" data-slot="item-logo">{{ item.logo }}</div>
        </ng-template>
      }
    </section>
  `,
})
export class LogoCloudFixture {
  protected readonly p = parityProps();
}
