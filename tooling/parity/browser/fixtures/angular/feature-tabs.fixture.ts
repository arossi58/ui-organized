import { Component } from "@angular/core";
import {
  UioFeatureTabs,
  UioFeatureTabsActions,
  UioFeatureTabsItemMedia,
} from "@ui-organized/angular-blocks";
// The items' icons are names, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots`: see block-slots.ts. The items reach the block with their `media`
 * string on them, and the item-media template renders it as the `item-media`
 * slot for the items that have it. `value` is bound one way where a case sets
 * it, as React's controlled `value` without `onValueChange`.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioFeatureTabs, UioFeatureTabsActions, UioFeatureTabsItemMedia],
  template: `
    <section
      uioFeatureTabs
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [items]="p['items']"
      [variant]="p['variant'] ?? 'tabs'"
      [mediaPosition]="p['mediaPosition'] ?? 'end'"
      [align]="p['align'] ?? 'start'"
      [value]="p['value']"
      [defaultValue]="p['defaultValue']"
      [tone]="p['tone'] ?? 'default'"
    >
      <ng-template uioFeatureTabsItemMedia let-item>
        <div class="parity-slot" data-slot="item-media">{{ item.media }}</div>
      </ng-template>
      @if (s["actions"] != null) {
        <div uioFeatureTabsActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
    </section>
  `,
})
export class FeatureTabsFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
