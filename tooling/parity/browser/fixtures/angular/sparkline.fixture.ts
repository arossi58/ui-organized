import { Component } from "@angular/core";
import { UioSparkline } from "@ui-organized/angular-charts";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * The sparkline, bound prop by prop. A bound `undefined` replaces an Angular
 * input's default (and `booleanAttribute` turns it into `false`), so every
 * input the scenarios may leave out is given React's default here.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioSparkline],
  template: `
    <div
      uioSparkline
      [label]="p['label']"
      [data]="p['data']"
      [value]="p['value']"
      [index]="p['index']"
      [variant]="p['variant']"
      [color]="p['color']"
      [height]="p['height'] ?? 32"
      [trendLabel]="p['trendLabel']"
      [locale]="p['locale']"
    ></div>
  `,
})
export class SparklineFixture {
  protected readonly p = parityProps();
}
