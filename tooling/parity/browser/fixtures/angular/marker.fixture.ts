import { Component } from "@angular/core";
import { UioMarker } from "@ui-organized/angular";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioMarker],
  template: `
    <div
      uioMarker
      [variant]="p['variant'] ?? 'default'"
      [align]="p['align'] ?? 'center'"
      [icon]="p['icon']"
      [live]="!!p['live']"
      [pending]="!!p['pending']"
    >
      Today
    </div>
  `,
})
export class MarkerFixture {
  protected readonly p = parityProps();
}
