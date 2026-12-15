import { Component } from "@angular/core";
import { UioMapChart } from "@ui-organized/angular-charts";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * The map chart, bound prop by prop. A bound `undefined` replaces an Angular
 * input's default (and `booleanAttribute` turns it into `false`), so every
 * input the scenarios may leave out is given React's default here.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioMapChart],
  template: `
    <figure
      uioMapChart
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
      [topology]="p['topology']"
      [object]="p['object']"
      [data]="p['data']"
      [variant]="p['variant']"
      [projection]="p['projection']"
      [center]="p['center']"
      [graticule]="p['graticule']"
      [index]="p['index']"
      [match]="p['match']"
      [value]="p['value']"
      [indexLabel]="p['indexLabel']"
      [valueLabel]="p['valueLabel']"
      [lon]="p['lon']"
      [lat]="p['lat']"
      [lonLabel]="p['lonLabel']"
      [latLabel]="p['latLabel']"
      [direction]="p['direction']"
      [directionLabel]="p['directionLabel']"
      [from]="p['from']"
      [to]="p['to']"
      [fromLabel]="p['fromLabel']"
      [toLabel]="p['toLabel']"
      [places]="p['places']"
    ></figure>
  `,
})
export class MapChartFixture {
  protected readonly p = parityProps();
}
