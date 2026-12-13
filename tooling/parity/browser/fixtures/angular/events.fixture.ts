import { Component } from "@angular/core";
import {
  UioEvents,
  UioEventsActions,
  UioEventsFooter,
  UioEventsNoEvents,
} from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `noEvents`, `footer`): see block-slots.ts.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioEvents, UioEventsActions, UioEventsFooter, UioEventsNoEvents],
  template: `
    <section
      uioEvents
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [events]="p['events']"
      [variant]="p['variant'] ?? 'list'"
      [columns]="p['columns']"
      [align]="p['align'] ?? 'start'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioEventsActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["noEvents"] != null) {
        <div uioEventsNoEvents class="parity-slot" data-slot="noEvents">{{ s["noEvents"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioEventsFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class EventsFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
