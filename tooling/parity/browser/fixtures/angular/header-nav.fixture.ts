import { Component } from "@angular/core";
import { UioHeaderNav, UioHeaderNavActions, UioHeaderNavBrand } from "@ui-organized/angular-blocks";
// The links' icons are names, and the menu button's and the triggers' are
// glyphs, all drawn from the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots`: see block-slots.ts. `actions` is an `ng-template`, because the
 * block draws it twice, in the bar and at the foot of the open sheet. `as` is
 * React's `render`, `header` unless set: in Angular the attribute goes on
 * another host, and the slots are written out in both, because a block finds
 * its slots among its own children.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioHeaderNav, UioHeaderNavActions, UioHeaderNavBrand],
  template: `
    @if (p["as"] === "div") {
      <div
        uioHeaderNav
        [items]="p['items'] ?? []"
        [collapseBelow]="p['collapseBelow'] ?? 'md'"
        [sticky]="p['sticky'] ?? false"
        [open]="p['open']"
        [defaultOpen]="p['defaultOpen'] ?? false"
        [navLabel]="p['navLabel'] ?? 'Main'"
        [menuLabel]="p['menuLabel'] ?? 'Open navigation'"
        [sheetTitle]="p['sheetTitle'] ?? 'Menu'"
        [tone]="p['tone'] ?? 'default'"
        [width]="p['width'] ?? 'lg'"
      >
        @if (s["brand"] != null) {
          <div uioHeaderNavBrand class="parity-slot" data-slot="brand">{{ s["brand"] }}</div>
        }
        @if (s["actions"] != null) {
          <ng-template uioHeaderNavActions>
            <div class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
          </ng-template>
        }
      </div>
    } @else {
      <header
        uioHeaderNav
        [items]="p['items'] ?? []"
        [collapseBelow]="p['collapseBelow'] ?? 'md'"
        [sticky]="p['sticky'] ?? false"
        [open]="p['open']"
        [defaultOpen]="p['defaultOpen'] ?? false"
        [navLabel]="p['navLabel'] ?? 'Main'"
        [menuLabel]="p['menuLabel'] ?? 'Open navigation'"
        [sheetTitle]="p['sheetTitle'] ?? 'Menu'"
        [tone]="p['tone'] ?? 'default'"
        [width]="p['width'] ?? 'lg'"
      >
        @if (s["brand"] != null) {
          <div uioHeaderNavBrand class="parity-slot" data-slot="brand">{{ s["brand"] }}</div>
        }
        @if (s["actions"] != null) {
          <ng-template uioHeaderNavActions>
            <div class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
          </ng-template>
        }
      </header>
    }
  `,
})
export class HeaderNavFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
