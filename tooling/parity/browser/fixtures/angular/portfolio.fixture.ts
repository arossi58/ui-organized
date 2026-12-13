import { Component } from "@angular/core";
import {
  UioPortfolio,
  UioPortfolioActions,
  UioPortfolioNoResults,
} from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `noResults`): see block-slots.ts. `category` is bound one
 * way where a case sets it, as React's controlled prop without its callback.
 * `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioPortfolio, UioPortfolioActions, UioPortfolioNoResults],
  template: `
    <section
      uioPortfolio
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [items]="p['items']"
      [variant]="p['variant'] ?? 'grid'"
      [columns]="p['columns'] ?? 3"
      [aspectRatio]="p['aspectRatio'] ?? 'landscape'"
      [align]="p['align'] ?? 'start'"
      [filter]="p['filter']"
      [filterLabel]="p['filterLabel'] ?? 'Category'"
      [category]="p['category']"
      [defaultCategory]="p['defaultCategory'] ?? null"
      [resultsLabel]="p['resultsLabel'] ?? 'Results: {count}'"
      [tone]="p['tone'] ?? 'default'"
      [padding]="p['padding'] ?? 'md'"
      [width]="p['width'] ?? 'lg'"
    >
      @if (s["actions"] != null) {
        <div uioPortfolioActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["noResults"] != null) {
        <div uioPortfolioNoResults class="parity-slot" data-slot="noResults">
          {{ s["noResults"] }}
        </div>
      }
    </section>
  `,
})
export class PortfolioFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
