import { Component } from "@angular/core";
import {
  UioFeatureGrid,
  UioFeatureGridActions,
  UioFeatureGridFooter,
  UioFeatureGridItemMedia,
} from "@ui-organized/angular-blocks";
// The items' icons are names, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots`: see block-slots.ts. The items reach the grid with their `media`
 * string on them, and the item-media template renders it as the `item-media`
 * slot for the items that have it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioFeatureGrid, UioFeatureGridActions, UioFeatureGridFooter, UioFeatureGridItemMedia],
  template: `
    <section
      uioFeatureGrid
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [items]="p['items']"
      [columns]="p['columns'] ?? 3"
      [variant]="p['variant'] ?? 'plain'"
      [align]="p['align'] ?? 'start'"
      [tone]="p['tone'] ?? 'default'"
    >
      <ng-template uioFeatureGridItemMedia let-item>
        <div class="parity-slot" data-slot="item-media">{{ item.media }}</div>
      </ng-template>
      @if (s["actions"] != null) {
        <div uioFeatureGridActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioFeatureGridFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class FeatureGridFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
