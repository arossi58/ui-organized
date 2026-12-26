import { Component } from "@angular/core";
import { UioClipboard } from "@ui-organized/angular";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * The copy scenarios stub `navigator.clipboard` before they click (see the
 * `clipboard` step), so the copied and the refused states are compared here as
 * well as the idle one.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioClipboard],
  template: `
    <div
      uioClipboard
      [value]="p['value'] ?? ''"
      [label]="p['label']"
      [helperText]="p['helperText']"
      [variant]="p['variant'] ?? 'input'"
      [size]="p['size'] ?? 'md'"
      [copyLabel]="p['copyLabel'] ?? 'Copy'"
      [copiedLabel]="p['copiedLabel'] ?? 'Copied'"
      [timeout]="p['timeout'] ?? 3000"
    ></div>
  `,
})
export class ClipboardFixture {
  protected readonly p = parityProps();
}
