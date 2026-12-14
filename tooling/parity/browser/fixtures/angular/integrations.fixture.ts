import { Component } from "@angular/core";
import {
  UioIntegrations,
  UioIntegrationsActions,
  UioIntegrationsItemLogo,
  UioIntegrationsNoResults,
} from "@ui-organized/angular-blocks";
// The items' icons are names, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `noResults`): see block-slots.ts. Each item's `logo`
 * string is the `item-logo` slot, drawn by the item-logo template for the
 * items that have one. `category` and `query` are bound one way where a case
 * sets them, as React's controlled props without their callbacks.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioIntegrations,
    UioIntegrationsActions,
    UioIntegrationsItemLogo,
    UioIntegrationsNoResults,
  ],
  template: `
    <section
      uioIntegrations
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [items]="p['items']"
      [variant]="p['variant'] ?? 'grid'"
      [columns]="p['columns']"
      [align]="p['align'] ?? 'start'"
      [filter]="p['filter']"
      [filterLabel]="p['filterLabel'] ?? 'Category'"
      [category]="p['category']"
      [defaultCategory]="p['defaultCategory'] ?? null"
      [search]="p['search']"
      [query]="p['query']"
      [defaultQuery]="p['defaultQuery'] ?? ''"
      [resultsLabel]="p['resultsLabel'] ?? 'Results: {count}'"
      [tone]="p['tone'] ?? 'default'"
    >
      <ng-template uioIntegrationsItemLogo let-item>
        <div class="parity-slot" data-slot="item-logo">{{ item.logo }}</div>
      </ng-template>
      @if (s["actions"] != null) {
        <div uioIntegrationsActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["noResults"] != null) {
        <div uioIntegrationsNoResults class="parity-slot" data-slot="noResults">
          {{ s["noResults"] }}
        </div>
      }
    </section>
  `,
})
export class IntegrationsFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
