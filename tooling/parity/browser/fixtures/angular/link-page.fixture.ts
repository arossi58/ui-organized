import { Component } from "@angular/core";
import { UioLinkPage, UioLinkPageFooter } from "@ui-organized/angular-blocks";
// The blocks icons are names or glyphs, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`footer`): see block-slots.ts. `as` is the host element: the
 * attribute goes on another host.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioLinkPage, UioLinkPageFooter],
  template: `
    @if (p["as"] === "main") {
      <main
        uioLinkPage
        [name]="p['name']"
        [description]="p['description']"
        [links]="p['links']"
        [socials]="p['socials']"
        [tone]="p['tone'] ?? 'default'"
        [fill]="p['fill'] ?? true"
        [headingLevel]="p['headingLevel'] ?? 1"
        [linksLabel]="p['linksLabel'] ?? 'Links'"
        [socialsLabel]="p['socialsLabel'] ?? 'Social profiles'"
      >
        @if (s["footer"] != null) {
          <div uioLinkPageFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
        }
      </main>
    } @else {
      <div
        uioLinkPage
        [name]="p['name']"
        [description]="p['description']"
        [links]="p['links']"
        [socials]="p['socials']"
        [tone]="p['tone'] ?? 'default'"
        [fill]="p['fill'] ?? true"
        [headingLevel]="p['headingLevel'] ?? 1"
        [linksLabel]="p['linksLabel'] ?? 'Links'"
        [socialsLabel]="p['socialsLabel'] ?? 'Social profiles'"
      >
        @if (s["footer"] != null) {
          <div uioLinkPageFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
        }
      </div>
    }
  `,
})
export class LinkPageFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
