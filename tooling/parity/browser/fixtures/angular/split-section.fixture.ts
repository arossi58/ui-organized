import { Component } from "@angular/core";
import {
  UioSplitSection,
  UioSplitSectionActions,
  UioSplitSectionContent,
  UioSplitSectionMedia,
} from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots`: see block-slots.ts. `aria-label` is bound with `[attr.aria-label]`,
 * the way a caller names a section from data, so the block has to see a bound
 * attribute as well as a static one.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioSplitSection, UioSplitSectionMedia, UioSplitSectionActions, UioSplitSectionContent],
  template: `
    <section
      uioSplitSection
      [attr.aria-label]="p['aria-label'] ?? null"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [mediaPosition]="p['mediaPosition'] ?? 'end'"
      [align]="p['align'] ?? 'center'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["media"] != null) {
        <div uioSplitSectionMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
      }
      @if (s["actions"] != null) {
        <div uioSplitSectionActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["children"] != null) {
        <div uioSplitSectionContent class="parity-slot" data-slot="children">
          {{ s["children"] }}
        </div>
      }
    </section>
  `,
})
export class SplitSectionFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
