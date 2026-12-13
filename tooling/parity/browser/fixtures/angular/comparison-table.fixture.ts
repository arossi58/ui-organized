import { Component } from "@angular/core";
import {
  UioComparisonTable,
  UioComparisonTableActions,
  UioComparisonTableFooter,
} from "@ui-organized/angular-blocks";
// The checks and dashes are glyphs, drawn from the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `slots`: see block-slots.ts. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioComparisonTable, UioComparisonTableActions, UioComparisonTableFooter],
  template: `
    <section
      uioComparisonTable
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [plans]="p['plans']"
      [groups]="p['groups']"
      [includedLabel]="p['includedLabel'] ?? 'Included'"
      [excludedLabel]="p['excludedLabel'] ?? 'Not included'"
      [caption]="p['caption']"
      [label]="p['label'] ?? 'Plan comparison'"
      [align]="p['align'] ?? 'center'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioComparisonTableActions class="parity-slot" data-slot="actions">
          {{ s["actions"] }}
        </div>
      }
      @if (s["footer"] != null) {
        <div uioComparisonTableFooter class="parity-slot" data-slot="footer">
          {{ s["footer"] }}
        </div>
      }
    </section>
  `,
})
export class ComparisonTableFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
