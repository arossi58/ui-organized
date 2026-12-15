import { Component } from "@angular/core";
import { UioHeatmapChart } from "@ui-organized/angular-charts";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * The heatmap, bound prop by prop. A bound `undefined` replaces an Angular
 * input's default (and `booleanAttribute` turns it into `false`), so every
 * input the scenarios may leave out is given React's default here.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioHeatmapChart],
  template: `
    <figure
      uioHeatmapChart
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
      [data]="p['data']"
      [x]="p['x']"
      [y]="p['y']"
      [value]="p['value']"
      [yLabel]="p['yLabel']"
      [valueLabel]="p['valueLabel']"
      [colorScale]="p['colorScale']"
      [valueLabels]="p['valueLabels']"
      [xFormat]="p['xFormat']"
      [yFormat]="p['yFormat']"
    ></figure>
  `,
})
export class HeatmapChartFixture {
  protected readonly p = parityProps();
}
