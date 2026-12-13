import { Component } from "@angular/core";
import {
  UioDetailHeader,
  UioDetailHeaderActions,
  UioDetailHeaderMedia,
} from "@ui-organized/angular-blocks";
// The blocks icons are names or glyphs, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `media`): see block-slots.ts. `aria-label` goes on the
 * host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioDetailHeader, UioDetailHeaderActions, UioDetailHeaderMedia],
  template: `
    <section
      uioDetailHeader
      [attr.aria-label]="p['aria-label']"
      [layout]="p['layout'] ?? 'stacked'"
      [align]="p['align'] ?? 'start'"
      [breadcrumbs]="p['breadcrumbs']"
      [breadcrumbLabel]="p['breadcrumbLabel'] ?? 'Breadcrumb'"
      [tags]="p['tags']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 1"
      [byline]="p['byline']"
      [meta]="p['meta']"
      [countdown]="p['countdown']"
      [mediaPosition]="p['mediaPosition'] ?? 'end'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioDetailHeaderActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["media"] != null) {
        <div uioDetailHeaderMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
      }
    </section>
  `,
})
export class DetailHeaderFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
