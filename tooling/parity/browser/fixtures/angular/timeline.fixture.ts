import { Component } from "@angular/core";
import {
  UioTimeline,
  UioTimelineActions,
  UioTimelineItemMedia,
} from "@ui-organized/angular-blocks";
// The items' icons are names, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots`: see block-slots.ts. The items reach the block with their `media`
 * string on them, and the item-media template renders it as the `item-media`
 * slot for the entries that have it. `aria-label` goes on the host, where the
 * block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioTimeline, UioTimelineActions, UioTimelineItemMedia],
  template: `
    <section
      uioTimeline
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [items]="p['items']"
      [orientation]="p['orientation'] ?? 'vertical'"
      [alternate]="p['alternate'] ?? false"
      [reveal]="p['reveal'] ?? false"
      [align]="p['align'] ?? 'start'"
      [label]="p['label'] ?? 'Timeline'"
      [tone]="p['tone'] ?? 'default'"
    >
      <ng-template uioTimelineItemMedia let-item>
        <div class="parity-slot" data-slot="item-media">{{ item.media }}</div>
      </ng-template>
      @if (s["actions"] != null) {
        <div uioTimelineActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
    </section>
  `,
})
export class TimelineFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
