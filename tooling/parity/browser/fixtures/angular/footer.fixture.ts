import { Component } from "@angular/core";
import {
  UioFooter,
  UioFooterBrand,
  UioFooterNewsletter,
  UioFooterSocial,
} from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots`: see block-slots.ts. `as` is React's `render`, `footer` unless set:
 * in Angular the attribute goes on another host. The slots are written out in
 * both hosts, because a block finds its slots among its own children, which an
 * `ngTemplateOutlet` can't supply.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioFooter, UioFooterBrand, UioFooterNewsletter, UioFooterSocial],
  template: `
    @if (p["as"] === "div") {
      <div
        uioFooter
        [variant]="p['variant']"
        [tagline]="p['tagline']"
        [columns]="p['columns']"
        [links]="p['links']"
        [legal]="p['legal']"
        [legalLinks]="p['legalLinks']"
        [navLabel]="p['navLabel'] ?? 'Footer'"
        [headingLevel]="p['headingLevel'] ?? 2"
        [tone]="p['tone'] ?? 'default'"
        [padding]="p['padding'] ?? 'md'"
      >
        @if (s["brand"] != null) {
          <div uioFooterBrand class="parity-slot" data-slot="brand">{{ s["brand"] }}</div>
        }
        @if (s["newsletter"] != null) {
          <div uioFooterNewsletter class="parity-slot" data-slot="newsletter">
            {{ s["newsletter"] }}
          </div>
        }
        @if (s["social"] != null) {
          <div uioFooterSocial class="parity-slot" data-slot="social">{{ s["social"] }}</div>
        }
      </div>
    } @else {
      <footer
        uioFooter
        [variant]="p['variant']"
        [tagline]="p['tagline']"
        [columns]="p['columns']"
        [links]="p['links']"
        [legal]="p['legal']"
        [legalLinks]="p['legalLinks']"
        [navLabel]="p['navLabel'] ?? 'Footer'"
        [headingLevel]="p['headingLevel'] ?? 2"
        [tone]="p['tone'] ?? 'default'"
        [padding]="p['padding'] ?? 'md'"
      >
        @if (s["brand"] != null) {
          <div uioFooterBrand class="parity-slot" data-slot="brand">{{ s["brand"] }}</div>
        }
        @if (s["newsletter"] != null) {
          <div uioFooterNewsletter class="parity-slot" data-slot="newsletter">
            {{ s["newsletter"] }}
          </div>
        }
        @if (s["social"] != null) {
          <div uioFooterSocial class="parity-slot" data-slot="social">{{ s["social"] }}</div>
        }
      </footer>
    }
  `,
})
export class FooterFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
