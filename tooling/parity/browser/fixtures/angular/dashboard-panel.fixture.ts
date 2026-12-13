import { Component } from "@angular/core";
import {
  UioDashboardPanel,
  UioDashboardPanelActions,
  UioDashboardPanelContent,
  UioDashboardPanelEmpty,
  UioDashboardPanelError,
  UioDashboardPanelFooter,
  UioDashboardPanelLoading,
} from "@ui-organized/angular-blocks";
import { DASHBOARD_PANEL_SKELETON_HEIGHT } from "@ui-organized/blocks-core";
// The trend arrows and the Select's chevron resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `children`, `loading`, `empty`, `error`, `footer`): see
 * block-slots.ts. `children` is the content slot. `as` is the host element:
 * the attribute goes on another host. `aria-label` goes on the host, where the
 * block reads it. `rangeValue` is bound one way where a case sets it, so a
 * controlled range holds.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioDashboardPanel,
    UioDashboardPanelActions,
    UioDashboardPanelContent,
    UioDashboardPanelEmpty,
    UioDashboardPanelError,
    UioDashboardPanelFooter,
    UioDashboardPanelLoading,
  ],
  template: `
    @if (p["as"] === "div") {
      <div
        uioDashboardPanel
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [description]="p['description']"
        [headingLevel]="p['headingLevel'] ?? 3"
        [stats]="p['stats']"
        [changeLabels]="p['changeLabels']"
        [range]="p['range']"
        [rangeValue]="p['rangeValue']"
        [defaultRangeValue]="p['defaultRangeValue']"
        [rangeControl]="p['rangeControl'] ?? 'segmented'"
        [state]="p['state'] ?? 'ready'"
        [skeletonHeight]="p['skeletonHeight'] ?? skeletonHeight"
        [padding]="p['padding'] ?? 'md'"
      >
        @if (s["children"] != null) {
          <div uioDashboardPanelContent class="parity-slot" data-slot="children">
            {{ s["children"] }}
          </div>
        }
      </div>
    } @else {
      <section
        uioDashboardPanel
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [description]="p['description']"
        [headingLevel]="p['headingLevel'] ?? 3"
        [stats]="p['stats']"
        [changeLabels]="p['changeLabels']"
        [range]="p['range']"
        [rangeValue]="p['rangeValue']"
        [defaultRangeValue]="p['defaultRangeValue']"
        [rangeControl]="p['rangeControl'] ?? 'segmented'"
        [state]="p['state'] ?? 'ready'"
        [skeletonHeight]="p['skeletonHeight'] ?? skeletonHeight"
        [padding]="p['padding'] ?? 'md'"
      >
        @if (s["actions"] != null) {
          <div uioDashboardPanelActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
        @if (s["children"] != null) {
          <div uioDashboardPanelContent class="parity-slot" data-slot="children">
            {{ s["children"] }}
          </div>
        }
        @if (s["loading"] != null) {
          <div uioDashboardPanelLoading class="parity-slot" data-slot="loading">
            {{ s["loading"] }}
          </div>
        }
        @if (s["empty"] != null) {
          <div uioDashboardPanelEmpty class="parity-slot" data-slot="empty">{{ s["empty"] }}</div>
        }
        @if (s["error"] != null) {
          <div uioDashboardPanelError class="parity-slot" data-slot="error">{{ s["error"] }}</div>
        }
        @if (s["footer"] != null) {
          <div uioDashboardPanelFooter class="parity-slot" data-slot="footer">
            {{ s["footer"] }}
          </div>
        }
      </section>
    }
  `,
})
export class DashboardPanelFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly skeletonHeight = DASHBOARD_PANEL_SKELETON_HEIGHT;
}
