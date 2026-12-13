import { Component } from "@angular/core";
import {
  UioStatusPage,
  UioStatusPageContent,
  UioStatusPageMedia,
} from "@ui-organized/angular-blocks";
// The icon is a name or the status's system glyph, both resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`media`, `children`): see block-slots.ts. React's `children` is the
 * `uioStatusPageContent` slot. `as` is React's `render`: in Angular the
 * attribute goes on another host. A caller's `role` is a static attribute on
 * the host, which is where the block reads it, so the one a case uses
 * (`main`) has a host of its own. `aria-label` goes on the host too.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioStatusPage, UioStatusPageContent, UioStatusPageMedia],
  template: `
    @if (p["as"] === "main") {
      <main
        uioStatusPage
        [attr.aria-label]="p['aria-label']"
        [status]="p['status'] ?? 'not-found'"
        [layout]="p['layout'] ?? 'centered'"
        [align]="p['align']"
        [icon]="p['icon']"
        [code]="p['code']"
        [eyebrow]="p['eyebrow']"
        [title]="p['title']"
        [description]="p['description']"
        [actions]="p['actions']"
        [headingLevel]="p['headingLevel'] ?? 1"
        [tone]="p['tone'] ?? 'default'"
        [padding]="p['padding'] ?? 'lg'"
        [width]="p['width'] ?? 'lg'"
      >
        @if (s["media"] != null) {
          <div uioStatusPageMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
        }
        @if (s["children"] != null) {
          <div uioStatusPageContent class="parity-slot" data-slot="children">
            {{ s["children"] }}
          </div>
        }
      </main>
    } @else if (p["role"] === "main") {
      <section
        role="main"
        uioStatusPage
        [attr.aria-label]="p['aria-label']"
        [status]="p['status'] ?? 'not-found'"
        [layout]="p['layout'] ?? 'centered'"
        [align]="p['align']"
        [icon]="p['icon']"
        [code]="p['code']"
        [eyebrow]="p['eyebrow']"
        [title]="p['title']"
        [description]="p['description']"
        [actions]="p['actions']"
        [headingLevel]="p['headingLevel'] ?? 1"
        [tone]="p['tone'] ?? 'default'"
        [padding]="p['padding'] ?? 'lg'"
        [width]="p['width'] ?? 'lg'"
      >
        @if (s["media"] != null) {
          <div uioStatusPageMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
        }
        @if (s["children"] != null) {
          <div uioStatusPageContent class="parity-slot" data-slot="children">
            {{ s["children"] }}
          </div>
        }
      </section>
    } @else {
      <section
        uioStatusPage
        [attr.aria-label]="p['aria-label']"
        [status]="p['status'] ?? 'not-found'"
        [layout]="p['layout'] ?? 'centered'"
        [align]="p['align']"
        [icon]="p['icon']"
        [code]="p['code']"
        [eyebrow]="p['eyebrow']"
        [title]="p['title']"
        [description]="p['description']"
        [actions]="p['actions']"
        [headingLevel]="p['headingLevel'] ?? 1"
        [tone]="p['tone'] ?? 'default'"
        [padding]="p['padding'] ?? 'lg'"
        [width]="p['width'] ?? 'lg'"
      >
        @if (s["media"] != null) {
          <div uioStatusPageMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
        }
        @if (s["children"] != null) {
          <div uioStatusPageContent class="parity-slot" data-slot="children">
            {{ s["children"] }}
          </div>
        }
      </section>
    }
  `,
})
export class StatusPageFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
