import { Component } from "@angular/core";
import { UioBarChart, UioLineChart } from "@ui-organized/angular-charts";
import { LINKED_BARS, LINKED_LINE } from "../linkedCharts.js";
import { ANGULAR_ROOT } from "./parity-props.js";

/** Two charts with linked cursors; see `../linkedCharts.ts`. Every input bound, so none lands as an attribute. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioLineChart, UioBarChart],
  template: `
    <figure
      uioLineChart
      [label]="line.label"
      [data]="line.data"
      [index]="line.index"
      [series]="line.series"
      [locale]="line.locale"
      [syncId]="line.syncId"
    ></figure>
    <figure
      uioBarChart
      [label]="bars.label"
      [data]="bars.data"
      [index]="bars.index"
      [series]="bars.series"
      [locale]="bars.locale"
      [syncId]="bars.syncId"
    ></figure>
  `,
})
export class LinkedChartsFixture {
  protected readonly line = LINKED_LINE;
  protected readonly bars = LINKED_BARS;
}
