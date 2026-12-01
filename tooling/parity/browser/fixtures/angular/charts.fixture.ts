import { Component } from "@angular/core";
import {
  UioAreaChart,
  UioBarChart,
  UioDonutChart,
  UioLineChart,
  UioSparkline,
} from "@ui-organized/angular-charts";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * The charts, bound prop by prop. A bound `undefined` replaces an Angular
 * input's default (and `booleanAttribute` turns it into `false`), so every
 * input the scenarios may leave out is given React's default here.
 */

@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioLineChart],
  template: `
    <figure
      uioLineChart
      [label]="p['label']"
      [description]="p['description']"
      [captionVisible]="p['captionVisible'] ?? true"
      [height]="p['height'] ?? 240"
      [legend]="p['legend'] ?? 'auto'"
      [legendLabel]="p['legendLabel'] ?? 'Series'"
      [defaultView]="p['defaultView'] ?? 'chart'"
      [tableToggle]="p['tableToggle'] ?? true"
      [tableToggleLabel]="p['tableToggleLabel'] ?? 'Table'"
      [loading]="p['loading'] ?? false"
      [locale]="p['locale']"
      [tooltip]="p['tooltip']"
      [defaultHiddenSeries]="p['defaultHiddenSeries'] ?? []"
      [data]="p['data']"
      [index]="p['index']"
      [indexLabel]="p['indexLabel']"
      [series]="p['series']"
      [yDomain]="p['yDomain']"
      [grid]="p['grid']"
      [curve]="p['curve']"
    ></figure>
  `,
})
export class LineChartFixture {
  protected readonly p = parityProps();
}

@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioAreaChart],
  template: `
    <figure
      uioAreaChart
      [label]="p['label']"
      [description]="p['description']"
      [captionVisible]="p['captionVisible'] ?? true"
      [height]="p['height'] ?? 240"
      [legend]="p['legend'] ?? 'auto'"
      [legendLabel]="p['legendLabel'] ?? 'Series'"
      [defaultView]="p['defaultView'] ?? 'chart'"
      [tableToggle]="p['tableToggle'] ?? true"
      [tableToggleLabel]="p['tableToggleLabel'] ?? 'Table'"
      [loading]="p['loading'] ?? false"
      [locale]="p['locale']"
      [tooltip]="p['tooltip']"
      [defaultHiddenSeries]="p['defaultHiddenSeries'] ?? []"
      [data]="p['data']"
      [index]="p['index']"
      [indexLabel]="p['indexLabel']"
      [series]="p['series']"
      [yDomain]="p['yDomain']"
      [grid]="p['grid']"
      [curve]="p['curve']"
    ></figure>
  `,
})
export class AreaChartFixture {
  protected readonly p = parityProps();
}

@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioBarChart],
  template: `
    <figure
      uioBarChart
      [label]="p['label']"
      [description]="p['description']"
      [captionVisible]="p['captionVisible'] ?? true"
      [height]="p['height'] ?? 240"
      [legend]="p['legend'] ?? 'auto'"
      [legendLabel]="p['legendLabel'] ?? 'Series'"
      [defaultView]="p['defaultView'] ?? 'chart'"
      [tableToggle]="p['tableToggle'] ?? true"
      [tableToggleLabel]="p['tableToggleLabel'] ?? 'Table'"
      [loading]="p['loading'] ?? false"
      [locale]="p['locale']"
      [tooltip]="p['tooltip']"
      [defaultHiddenSeries]="p['defaultHiddenSeries'] ?? []"
      [data]="p['data']"
      [index]="p['index']"
      [indexLabel]="p['indexLabel']"
      [series]="p['series']"
      [yDomain]="p['yDomain']"
      [grid]="p['grid']"
      [layout]="p['layout']"
      [orientation]="p['orientation']"
    ></figure>
  `,
})
export class BarChartFixture {
  protected readonly p = parityProps();
}

@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioDonutChart],
  template: `
    <figure
      uioDonutChart
      [label]="p['label']"
      [description]="p['description']"
      [captionVisible]="p['captionVisible'] ?? true"
      [height]="p['height'] ?? 240"
      [legend]="p['legend'] ?? 'auto'"
      [legendLabel]="p['legendLabel'] ?? 'Series'"
      [defaultView]="p['defaultView'] ?? 'chart'"
      [tableToggle]="p['tableToggle'] ?? true"
      [tableToggleLabel]="p['tableToggleLabel'] ?? 'Table'"
      [loading]="p['loading'] ?? false"
      [locale]="p['locale']"
      [tooltip]="p['tooltip']"
      [defaultHiddenSeries]="p['defaultHiddenSeries'] ?? []"
      [data]="p['data']"
      [index]="p['index']"
      [value]="p['value']"
      [indexLabel]="p['indexLabel']"
      [valueLabel]="p['valueLabel']"
      [centerLabel]="p['centerLabel']"
      [centerValue]="p['centerValue']"
      [otherLabel]="p['otherLabel'] ?? 'Other'"
    ></figure>
  `,
})
export class DonutChartFixture {
  protected readonly p = parityProps();
}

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
