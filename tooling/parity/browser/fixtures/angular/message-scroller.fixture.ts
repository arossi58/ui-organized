import { Component } from "@angular/core";
import { UioMessageScroller } from "@ui-organized/angular";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

const lines = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

/** `tall` stands for a log that overflows; see cases/MessageScroller.tsx. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioMessageScroller],
  template: `
    <div
      uioMessageScroller
      [class.parity-tall]="!!p['tall']"
      [label]="p['label'] ?? 'Messages'"
      [streaming]="!!p['streaming']"
      [autoScroll]="p['autoScroll'] ?? true"
      [defaultPosition]="p['defaultPosition'] ?? 'end'"
      [jumpLabel]="p['jumpLabel'] ?? 'Jump to latest'"
    >
      @for (n of p["tall"] ? TALL : SHORT; track n) {
        <p>Message {{ n }}</p>
      }
    </div>
  `,
})
export class MessageScrollerFixture {
  protected readonly p = parityProps();
  protected readonly TALL = lines(12);
  protected readonly SHORT = lines(2);
}
