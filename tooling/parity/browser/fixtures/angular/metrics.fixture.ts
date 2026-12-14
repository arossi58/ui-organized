import { Component } from "@angular/core";
import { UioMetrics, UioMetricsActions, UioMetricsFooter } from "@ui-organized/angular-blocks";
// A delta's trend arrow is a glyph, drawn from the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `slots`: see block-slots.ts. `columns` is left unset unless the case sets it. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioMetrics, UioMetricsActions, UioMetricsFooter],
  template: `
    <section
      uioMetrics
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [items]="p['items']"
      [columns]="p['columns']"
      [variant]="p['variant'] ?? 'plain'"
      [align]="p['align'] ?? 'start'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioMetricsActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioMetricsFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class MetricsFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
