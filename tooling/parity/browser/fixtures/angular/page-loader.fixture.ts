import { Component } from "@angular/core";
import { UioPageLoader, UioPageLoaderContent } from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`children`): see block-slots.ts. The slot's element is the content
 * the loader stands over. `as` is the host element: the attribute goes on
 * another host.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioPageLoader, UioPageLoaderContent],
  template: `
    @if (p["as"] === "main") {
      <main
        uioPageLoader
        [variant]="p['variant'] ?? 'spinner'"
        [loading]="p['loading'] ?? true"
        [delay]="p['delay'] ?? 0"
        [label]="p['label'] ?? 'Loading'"
        [showLabel]="p['showLabel'] ?? false"
        [fill]="p['fill'] ?? false"
      >
        @if (s["children"] != null) {
          <div uioPageLoaderContent class="parity-slot" data-slot="children">
            {{ s["children"] }}
          </div>
        }
      </main>
    } @else {
      <div
        uioPageLoader
        [variant]="p['variant'] ?? 'spinner'"
        [loading]="p['loading'] ?? true"
        [delay]="p['delay'] ?? 0"
        [label]="p['label'] ?? 'Loading'"
        [showLabel]="p['showLabel'] ?? false"
        [fill]="p['fill'] ?? false"
      >
        @if (s["children"] != null) {
          <div uioPageLoaderContent class="parity-slot" data-slot="children">
            {{ s["children"] }}
          </div>
        }
      </div>
    }
  `,
})
export class PageLoaderFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
