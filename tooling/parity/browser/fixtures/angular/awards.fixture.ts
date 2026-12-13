import { Component } from "@angular/core";
import { UioAwards, UioAwardsActions, UioAwardsItemLogo } from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * Each award's `logo` string is the `item-logo` slot, drawn by the item-logo
 * template for the awards that have one. `aria-label` goes on the host, where
 * the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioAwards, UioAwardsActions, UioAwardsItemLogo],
  template: `
    <section
      uioAwards
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [items]="p['items']"
      [variant]="p['variant'] ?? 'grid'"
      [align]="p['align'] ?? 'center'"
      [columns]="p['columns']"
      [tone]="p['tone'] ?? 'default'"
    >
      <ng-template uioAwardsItemLogo let-item>
        <div class="parity-slot" data-slot="item-logo">{{ item.logo }}</div>
      </ng-template>
      @if (s["actions"] != null) {
        <div uioAwardsActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
    </section>
  `,
})
export class AwardsFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
