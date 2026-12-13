import { Component } from "@angular/core";
import {
  UioProfileHeader,
  UioProfileHeaderActions,
  UioProfileHeaderCover,
  UioProfileHeaderTabs,
} from "@ui-organized/angular-blocks";
// The details' icons resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`cover`, `actions`, `tabs`): see block-slots.ts. `as` is the host
 * element: the attribute goes on another host. `aria-label` goes on the host.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioProfileHeader, UioProfileHeaderActions, UioProfileHeaderCover, UioProfileHeaderTabs],
  template: `
    @if (p["as"] === "div") {
      <div
        uioProfileHeader
        [attr.aria-label]="p['aria-label']"
        [profile]="p['profile']"
        [layout]="p['layout'] ?? 'plain'"
        [headingLevel]="p['headingLevel'] ?? 1"
        [avatarSize]="p['avatarSize'] ?? 'xl'"
        [stats]="p['stats']"
        [statsLabel]="p['statsLabel'] ?? 'Stats'"
        [align]="p['align'] ?? 'start'"
        [tone]="p['tone'] ?? 'default'"
      >
        @if (s["cover"] != null) {
          <div uioProfileHeaderCover class="parity-slot" data-slot="cover">{{ s["cover"] }}</div>
        }
        @if (s["actions"] != null) {
          <div uioProfileHeaderActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
        @if (s["tabs"] != null) {
          <div uioProfileHeaderTabs class="parity-slot" data-slot="tabs">{{ s["tabs"] }}</div>
        }
      </div>
    } @else {
      <header
        uioProfileHeader
        [attr.aria-label]="p['aria-label']"
        [profile]="p['profile']"
        [layout]="p['layout'] ?? 'plain'"
        [headingLevel]="p['headingLevel'] ?? 1"
        [avatarSize]="p['avatarSize'] ?? 'xl'"
        [stats]="p['stats']"
        [statsLabel]="p['statsLabel'] ?? 'Stats'"
        [align]="p['align'] ?? 'start'"
        [tone]="p['tone'] ?? 'default'"
      >
        @if (s["cover"] != null) {
          <div uioProfileHeaderCover class="parity-slot" data-slot="cover">{{ s["cover"] }}</div>
        }
        @if (s["actions"] != null) {
          <div uioProfileHeaderActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
        @if (s["tabs"] != null) {
          <div uioProfileHeaderTabs class="parity-slot" data-slot="tabs">{{ s["tabs"] }}</div>
        }
      </header>
    }
  `,
})
export class ProfileHeaderFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
