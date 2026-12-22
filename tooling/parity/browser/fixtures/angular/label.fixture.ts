import { Component } from "@angular/core";
import { UioLabel } from "@ui-organized/angular";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `<label uioLabel>` with no field around it, as React's standalone `Label`. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioLabel],
  template: `<label uioLabel [for]="p['htmlFor']">Email address</label>`,
})
export class LabelFixture {
  protected readonly p = parityProps();
}
