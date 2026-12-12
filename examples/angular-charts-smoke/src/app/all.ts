import { Component } from "@angular/core";
import { UioStat, UioStatChart } from "@ui-organized/angular";
import {
  UioAreaChart,
  UioBarChart,
  UioComposedChart,
  UioDonutChart,
  UioDotChart,
  UioFunnelChart,
  UioGanttChart,
  UioHeatmapChart,
  UioLineChart,
  UioScatterChart,
  UioSparkline,
  UioWaffleChart,
  UioWaterfallChart,
} from "@ui-organized/angular-charts";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    UioLineChart,
    UioAreaChart,
    UioBarChart,
    UioDonutChart,
    UioScatterChart,
    UioDotChart,
    UioComposedChart,
    UioWaterfallChart,
    UioFunnelChart,
    UioHeatmapChart,
    UioWaffleChart,
    UioGanttChart,
    UioSparkline,
    UioStat,
    UioStatChart,
  ],
  template: `
    <main>
      <figure
        uioLineChart
        label="Revenue by month"
        [data]="months"
        index="month"
        [series]="series"
        locale="en-US"
      ></figure>
      <figure
        uioAreaChart
        label="Revenue and costs, month by month"
        [data]="months"
        index="month"
        [series]="series.slice(0, 2)"
        [references]="references"
        locale="en-US"
      ></figure>
      <figure
        uioBarChart
        label="Revenue and costs"
        [data]="months"
        index="month"
        [series]="series.slice(0, 2)"
        layout="stacked"
        locale="en-US"
      ></figure>
      <figure
        uioDonutChart
        label="Visits by channel"
        [data]="channels"
        index="channel"
        value="visits"
        locale="en-US"
      ></figure>
      <figure
        uioScatterChart
        label="Revenue against ad spend"
        [data]="campaigns"
        x="spend"
        y="revenue"
        size="orders"
        group="channel"
        index="campaign"
        xLabel="Ad spend"
        yLabel="Revenue"
        locale="en-US"
      ></figure>
      <figure
        uioDotChart
        label="Scores by store"
        [data]="stores"
        index="store"
        [series]="storeSeries"
        variant="dumbbell"
        locale="en-US"
      ></figure>
      <figure
        uioComposedChart
        label="Revenue, costs and refunds"
        [data]="months"
        index="month"
        [series]="composedSeries"
        locale="en-US"
      ></figure>
      <figure
        uioWaterfallChart
        label="Profit in June"
        [data]="steps"
        index="line"
        value="amount"
        total="total"
        locale="en-US"
      ></figure>
      <figure
        uioFunnelChart
        label="Sign-ups in June"
        [data]="stages"
        index="stage"
        value="people"
        locale="en-US"
      ></figure>
      <figure
        uioHeatmapChart
        label="Visits by day"
        [data]="visits"
        x="slot"
        y="day"
        value="visits"
        locale="en-US"
      ></figure>
      <figure
        uioWaffleChart
        label="Members by plan"
        [data]="plans"
        index="plan"
        value="members"
        locale="en-US"
      ></figure>
      <figure
        uioGanttChart
        label="Release plan"
        [data]="tasks"
        index="task"
        start="start"
        end="end"
        group="team"
        locale="en-US"
      ></figure>
      <div uioStat label="Revenue" value="$190K">
        <div uioStatChart>
          <div
            uioSparkline
            label="Revenue, last 6 months"
            [data]="months"
            value="revenue"
            locale="en-US"
          ></div>
        </div>
      </div>
    </main>
  `,
})
export class AllCharts {
  protected readonly months = [
    { month: "Jan", revenue: 120, costs: 80, refunds: 9 },
    { month: "Feb", revenue: 140, costs: 85, refunds: 12 },
    { month: "Mar", revenue: 135, costs: 90, refunds: 8 },
    { month: "Apr", revenue: 160, costs: 95, refunds: 11 },
    { month: "May", revenue: 175, costs: 99, refunds: 10 },
    { month: "Jun", revenue: 190, costs: 104, refunds: 14 },
  ];
  protected readonly series = [
    { key: "revenue", label: "Revenue" },
    { key: "costs", label: "Costs" },
    { key: "refunds", label: "Refunds" },
  ];
  /** A line, a band and an index line: every kind of reference. */
  protected readonly references = [
    { label: "Target", value: 200 },
    { label: "Normal costs", from: 80, to: 100 },
    { label: "Launch", axis: "index" as const, value: "Apr" },
  ];
  protected readonly channels = [
    { channel: "Search", visits: 52 },
    { channel: "Direct", visits: 27 },
    { channel: "Referral", visits: 21 },
  ];
  protected readonly campaigns = [
    { campaign: "Spring sale", channel: "Search", spend: 1200, revenue: 4800, orders: 160 },
    { campaign: "Seed swap", channel: "Social", spend: 400, revenue: 900, orders: 40 },
    { campaign: "Herb kits", channel: "Search", spend: 2600, revenue: 7100, orders: 250 },
    { campaign: "Newsletter", channel: "Email", spend: 150, revenue: 2100, orders: 90 },
  ];
  protected readonly stores = [
    { store: "Leeds", last: 42, now: 58 },
    { store: "Bristol", last: 61, now: 55 },
    { store: "Glasgow", last: 35, now: 49 },
  ];
  protected readonly storeSeries = [
    { key: "last", label: "Last year" },
    { key: "now", label: "This year" },
  ];
  protected readonly steps = [
    { line: "Revenue", amount: 190 },
    { line: "Costs", amount: -104 },
    { line: "Refunds", amount: -14 },
    { line: "Profit", total: true },
  ];
  protected readonly stages = [
    { stage: "Visited", people: 1200 },
    { stage: "Signed up", people: 480 },
    { stage: "Paid", people: 96 },
  ];
  /** Visits by day and time of day; Tuesday evening's count is missing. */
  protected readonly visits = [
    { day: "Mon", slot: "Morning", visits: 40 },
    { day: "Mon", slot: "Evening", visits: 90 },
    { day: "Tue", slot: "Morning", visits: 55 },
    { day: "Tue", slot: "Evening", visits: null },
  ];
  /** Members by plan: shares that don't fall on whole squares. */
  protected readonly plans = [
    { plan: "Annual", members: 482 },
    { plan: "Monthly", members: 315 },
    { plan: "Trial", members: 146 },
  ];
  /** A release plan by team, in epoch ms, with a launch that ends as it starts. */
  protected readonly tasks = [
    { task: "Design", team: "Product", start: Date.UTC(2026, 2, 2), end: Date.UTC(2026, 2, 9) },
    { task: "Build", team: "Engineering", start: Date.UTC(2026, 2, 9), end: Date.UTC(2026, 2, 23) },
    {
      task: "Launch",
      team: "Engineering",
      start: Date.UTC(2026, 2, 24),
      end: Date.UTC(2026, 2, 24),
    },
  ];
  protected readonly composedSeries = [
    { key: "revenue", label: "Revenue", type: "bar" },
    { key: "costs", label: "Costs", type: "line" },
    { key: "refunds", label: "Refunds", type: "line", axis: "secondary" },
  ] as const;
}
