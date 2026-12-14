import { Component } from "@angular/core";
import {
  UioCollectionHeader,
  UioCollectionHeaderActions,
  UioCollectionHeaderFeatured,
} from "@ui-organized/angular-blocks";
// The blocks icons are names or glyphs, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `featured`): see block-slots.ts. `category` and `query`
 * are bound one way where a case sets them, as React's controlled props
 * without their callbacks: the block then holds them where the case does.
 * `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioCollectionHeader, UioCollectionHeaderActions, UioCollectionHeaderFeatured],
  template: `
    <section
      uioCollectionHeader
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 1"
      [align]="p['align'] ?? 'start'"
      [categories]="p['categories']"
      [allLabel]="p['allLabel']"
      [category]="p['category']"
      [defaultCategory]="p['defaultCategory'] ?? null"
      [filterLabel]="p['filterLabel'] ?? 'Category'"
      [search]="p['search']"
      [query]="p['query']"
      [defaultQuery]="p['defaultQuery'] ?? ''"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioCollectionHeaderActions class="parity-slot" data-slot="actions">
          {{ s["actions"] }}
        </div>
      }
      @if (s["featured"] != null) {
        <div uioCollectionHeaderFeatured class="parity-slot" data-slot="featured">
          {{ s["featured"] }}
        </div>
      }
    </section>
  `,
})
export class CollectionHeaderFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
