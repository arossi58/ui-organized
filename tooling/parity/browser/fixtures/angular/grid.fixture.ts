import { Component } from "@angular/core";
import { UioGrid } from "@ui-organized/angular-blocks";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `as` is React's `render`: in Angular the attribute goes on another host. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioGrid],
  template: `
    @if (p["as"] === "ul") {
      <ul uioGrid [columns]="p['columns'] ?? 3" [gap]="p['gap'] ?? 'md'">
        @for (cell of cells; track cell) {
          <li>{{ cell }}</li>
        }
      </ul>
    } @else {
      <div uioGrid [columns]="p['columns'] ?? 3" [gap]="p['gap'] ?? 'md'">
        @for (cell of cells; track cell) {
          <div>{{ cell }}</div>
        }
      </div>
    }
  `,
})
export class GridFixture {
  protected readonly p = parityProps();
  protected readonly cells = ["Cell 1", "Cell 2", "Cell 3", "Cell 4"];
}
