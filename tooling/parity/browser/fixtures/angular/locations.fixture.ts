import { Component } from "@angular/core";
import { UioLocations, UioLocationsActions, UioLocationsMap } from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`map`, `actions`): see block-slots.ts. `selected` is bound one way
 * where a case sets it, as React's controlled prop without its callback.
 * `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioLocations, UioLocationsActions, UioLocationsMap],
  template: `
    <section
      uioLocations
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [locations]="p['locations']"
      [layout]="p['layout'] ?? 'split'"
      [mapPosition]="p['mapPosition'] ?? 'end'"
      [selectable]="p['selectable'] ?? false"
      [selected]="p['selected']"
      [defaultSelected]="p['defaultSelected'] ?? null"
      [mapLabel]="p['mapLabel'] ?? 'Map'"
      [align]="p['align'] ?? 'start'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioLocationsActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["map"] != null) {
        <div uioLocationsMap class="parity-slot" data-slot="map">{{ s["map"] }}</div>
      }
    </section>
  `,
})
export class LocationsFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
