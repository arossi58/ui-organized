import { Component } from "@angular/core";
import { UioCombobox } from "@ui-organized/angular";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `defaultValue` in React is the uncontrolled initial value; a `model()` is
 * uncontrolled until something binds it, so `[value]` is both — the same fork
 * `UioSwitch` describes. `open` / `defaultOpen` collapse into `[open]` the same
 * way.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioCombobox],
  template: `
    <div
      uioCombobox
      [options]="p['options'] ?? []"
      [label]="p['label']"
      [placeholder]="p['placeholder']"
      [helperText]="p['helperText']"
      [error]="p['error']"
      [size]="p['size'] ?? 'md'"
      [name]="p['name']"
      [formValue]="p['formValue'] ?? 'text'"
      [required]="p['required'] ?? false"
      [disabled]="p['disabled'] ?? false"
      [emptyMessage]="p['emptyMessage'] ?? 'No results found.'"
      [limit]="p['limit'] ?? 100"
      [moreMessage]="p['moreMessage'] ?? 'Keep typing to see more results.'"
      [value]="p['multiple'] ? undefined : (p['defaultValue'] ?? p['value'])"
      [multiple]="!!p['multiple']"
      [values]="values"
      [clearLabel]="p['clearLabel'] ?? 'Clear all'"
      [open]="p['open'] ?? p['defaultOpen'] ?? false"
    ></div>
  `,
})
export class ComboboxFixture {
  protected readonly p = parityProps();
  /** Read once into a field, for the reason DateRangeInputFixture gives. */
  protected readonly values = (this.p["multiple"] ? (this.p["defaultValue"] ?? []) : []) as string[];
}
