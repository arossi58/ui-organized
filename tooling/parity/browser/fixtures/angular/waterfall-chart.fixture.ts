import { Component } from "@angular/core";
import { UioWaterfallChart } from "@ui-organized/angular-charts";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * The waterfall chart, bound prop by prop. A bound `undefined` replaces an
 * Angular input's default (and `booleanAttribute` turns it into `false`), so
 * every input the scenarios may leave out is given React's default here.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioWaterfallChart],
  template: `
    <figure
      uioWaterfallChart
      [label]="p['label']"
      [description]="p['description']"
      [captionVisible]="p['captionVisible'] ?? true"
      [height]="p['height'] ?? 240"
      [textSize]="p['textSize'] ?? 'md'"
      [palette]="p['palette'] ?? 'categorical'"
      [exportable]="p['exportable'] ?? false"
      [exportFilename]="p['exportFilename']"
      [exportLabel]="p['exportLabel'] ?? 'Download'"
      [exportSvgLabel]="p['exportSvgLabel'] ?? 'SVG'"
      [exportPngLabel]="p['exportPngLabel'] ?? 'PNG'"
      [legend]="p['legend'] ?? 'auto'"
      [legendLabel]="p['legendLabel'] ?? 'Series'"
      [defaultView]="p['defaultView'] ?? 'chart'"
      [tableToggle]="p['tableToggle'] ?? true"
      [tableToggleLabel]="p['tableToggleLabel'] ?? 'Table'"
      [keyboard]="p['keyboard'] ?? true"
      [keyboardHint]="
        p['keyboardHint'] ??
        'Use the arrow keys to step through the values. Enter pins one, Escape clears it.'
      "
      [loading]="p['loading'] ?? false"
      [valueFormat]="p['valueFormat']"
      [locale]="p['locale']"
      [tooltip]="p['tooltip']"
      [defaultHiddenSeries]="p['defaultHiddenSeries'] ?? []"
      [data]="p['data']"
      [index]="p['index']"
      [value]="p['value']"
      [total]="p['total']"
      [indexLabel]="p['indexLabel']"
      [valueLabel]="p['valueLabel']"
      [increaseLabel]="p['increaseLabel']"
      [decreaseLabel]="p['decreaseLabel']"
      [totalLabel]="p['totalLabel']"
      [valueLabels]="p['valueLabels']"
      [orientation]="p['orientation']"
      [indexFormat]="p['indexFormat']"
      [yDomain]="p['yDomain']"
      [grid]="p['grid']"
      [references]="p['references']"
    ></figure>
  `,
})
export class WaterfallChartFixture {
  protected readonly p = parityProps();
}
