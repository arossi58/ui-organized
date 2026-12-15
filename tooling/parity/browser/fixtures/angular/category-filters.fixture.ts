import { Component } from "@angular/core";
import { UioCategoryFilters, UioCategoryFiltersContent } from "@ui-organized/angular-blocks";
// The Accordion's chevrons, the checks and the chips' crosses resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`children`): see block-slots.ts. React's `children` is the
 * `uioCategoryFiltersContent` slot. `as` is the host element: the attribute
 * goes on another host. `class` (the cases' `className`) is the caller's own class on it, which is
 * how the harness holds a case narrow (`parity-narrow`).
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioCategoryFilters, UioCategoryFiltersContent],
  template: `
    @if (p["as"] === "aside") {
      <aside
        uioCategoryFilters
        [class]="p['class'] ?? ''"
        [groups]="p['groups']"
        [value]="p['value']"
        [defaultValue]="p['defaultValue']"
        [variant]="p['variant'] ?? 'responsive'"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [triggerLabel]="p['triggerLabel']"
        [applyLabel]="p['applyLabel']"
        [clearLabel]="p['clearLabel']"
        [showActive]="p['showActive'] ?? true"
        [removeLabel]="p['removeLabel'] ?? 'Remove filter: {label}'"
        [activeCountLabel]="p['activeCountLabel'] ?? 'Active filters: {count}'"
        [rangeMinLabel]="p['rangeMinLabel'] ?? 'Minimum'"
        [rangeMaxLabel]="p['rangeMaxLabel'] ?? 'Maximum'"
        [resultsLabel]="p['resultsLabel']"
      >
        @if (s["children"] != null) {
          <div uioCategoryFiltersContent class="parity-slot" data-slot="children">
            {{ s["children"] }}
          </div>
        }
      </aside>
    } @else {
      <div
        uioCategoryFilters
        [class]="p['class'] ?? ''"
        [groups]="p['groups']"
        [value]="p['value']"
        [defaultValue]="p['defaultValue']"
        [variant]="p['variant'] ?? 'responsive'"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [triggerLabel]="p['triggerLabel']"
        [applyLabel]="p['applyLabel']"
        [clearLabel]="p['clearLabel']"
        [showActive]="p['showActive'] ?? true"
        [removeLabel]="p['removeLabel'] ?? 'Remove filter: {label}'"
        [activeCountLabel]="p['activeCountLabel'] ?? 'Active filters: {count}'"
        [rangeMinLabel]="p['rangeMinLabel'] ?? 'Minimum'"
        [rangeMaxLabel]="p['rangeMaxLabel'] ?? 'Maximum'"
        [resultsLabel]="p['resultsLabel']"
      >
        @if (s["children"] != null) {
          <div uioCategoryFiltersContent class="parity-slot" data-slot="children">
            {{ s["children"] }}
          </div>
        }
      </div>
    }
  `,
})
export class CategoryFiltersFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
