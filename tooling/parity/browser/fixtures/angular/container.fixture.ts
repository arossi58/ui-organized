import { Component } from "@angular/core";
import { UioContainer } from "@ui-organized/angular-blocks";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `as` is React's `render`: in Angular the attribute goes on another host. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioContainer],
  template: `
    @if (p["as"] === "section") {
      <section uioContainer [width]="p['width'] ?? 'lg'"><p>Container content</p></section>
    } @else {
      <div uioContainer [width]="p['width'] ?? 'lg'"><p>Container content</p></div>
    }
  `,
})
export class ContainerFixture {
  protected readonly p = parityProps();
}
