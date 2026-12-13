import { Component } from "@angular/core";
import {
  UioChangelog,
  UioChangelogActions,
  UioChangelogFooter,
  UioChangelogItemContent,
} from "@ui-organized/angular-blocks";
// The blocks icons are names or glyphs, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `footer`): see block-slots.ts. The releases reach the
 * block with their `content` string on them, and the item-content template
 * renders it as the `item-content` slot for the releases that have it. `as`
 * is the host element: the attribute goes on another host. `aria-label` goes
 * on the host too.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioChangelog, UioChangelogActions, UioChangelogFooter, UioChangelogItemContent],
  template: `
    @if (p["as"] === "div") {
      <div
        uioChangelog
        [attr.aria-label]="p['aria-label']"
        [eyebrow]="p['eyebrow']"
        [title]="p['title']"
        [description]="p['description']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [releases]="p['releases']"
        [variant]="p['variant'] ?? 'rail'"
        [changeLabels]="p['changeLabels']"
        [groupChanges]="p['groupChanges'] ?? true"
        [changeLinkLabel]="p['changeLinkLabel'] ?? 'View change'"
        [align]="p['align'] ?? 'start'"
        [tone]="p['tone'] ?? 'default'"
      >
        <ng-template uioChangelogItemContent let-item>
          <div class="parity-slot" data-slot="item-content">{{ item.content }}</div>
        </ng-template>
        @if (s["actions"] != null) {
          <div uioChangelogActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
        }
        @if (s["footer"] != null) {
          <div uioChangelogFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
        }
      </div>
    } @else {
      <section
        uioChangelog
        [attr.aria-label]="p['aria-label']"
        [eyebrow]="p['eyebrow']"
        [title]="p['title']"
        [description]="p['description']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [releases]="p['releases']"
        [variant]="p['variant'] ?? 'rail'"
        [changeLabels]="p['changeLabels']"
        [groupChanges]="p['groupChanges'] ?? true"
        [changeLinkLabel]="p['changeLinkLabel'] ?? 'View change'"
        [align]="p['align'] ?? 'start'"
        [tone]="p['tone'] ?? 'default'"
      >
        <ng-template uioChangelogItemContent let-item>
          <div class="parity-slot" data-slot="item-content">{{ item.content }}</div>
        </ng-template>
        @if (s["actions"] != null) {
          <div uioChangelogActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
        }
        @if (s["footer"] != null) {
          <div uioChangelogFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
        }
      </section>
    }
  `,
})
export class ChangelogFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
