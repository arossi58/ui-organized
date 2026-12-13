import { Component } from "@angular/core";
import { UioSection } from "@ui-organized/angular-blocks";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `as` is React's `render`: in Angular the attribute goes on another host. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioSection],
  template: `
    @if (p["as"] === "footer") {
      <footer
        uioSection
        [tone]="p['tone'] ?? 'default'"
        [padding]="p['padding'] ?? 'md'"
        [width]="p['width'] ?? 'lg'"
      >
        <p>Section content</p>
      </footer>
    } @else {
      <section
        uioSection
        [tone]="p['tone'] ?? 'default'"
        [padding]="p['padding'] ?? 'md'"
        [width]="p['width'] ?? 'lg'"
      >
        <p>Section content</p>
      </section>
    }
  `,
})
export class SectionFixture {
  protected readonly p = parityProps();
}
