import { Component } from "@angular/core";
import { UioStat, UioStatChart } from "@ui-organized/angular";
import {
  UioAreaChart,
  UioBarChart,
  UioCandlestickChart,
  UioComposedChart,
  UioDistributionChart,
  UioDonutChart,
  UioDotChart,
  UioFunnelChart,
  UioGaugeChart,
  UioHistogramChart,
  UioGanttChart,
  UioHeatmapChart,
  UioLineChart,
  UioMapChart,
  UioRadarChart,
  UioRadialChart,
  UioNetworkChart,
  UioSankeyChart,
  UioMarimekkoChart,
  UioScatterChart,
  UioSparkline,
  UioTreeChart,
  UioWaffleChart,
  UioSunburstChart,
  UioTreemapChart,
  UioWaterfallChart,
} from "@ui-organized/angular-charts";
import { worldCountries } from "@ui-organized/charts-core/maps";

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
    UioCandlestickChart,
    UioDistributionChart,
    UioMapChart,
    UioRadarChart,
    UioRadialChart,
    UioGaugeChart,
    UioHistogramChart,
    UioSankeyChart,
    UioTreeChart,
    UioNetworkChart,
    UioHeatmapChart,
    UioWaffleChart,
    UioGanttChart,
    UioTreemapChart,
    UioSunburstChart,
    UioMarimekkoChart,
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
        uioCandlestickChart
        label="Share price in June"
        [data]="prices"
        index="day"
        locale="en-US"
      ></figure>
      <figure
        uioDistributionChart
        label="Waits by day"
        [data]="waits"
        index="day"
        value="minutes"
        locale="en-US"
      ></figure>
      <figure
        uioMapChart
        label="Visits by country"
        [topology]="world"
        [data]="countries"
        index="country"
        match="name"
        value="visits"
        locale="en-US"
      ></figure>
      <figure
        uioRadarChart
        label="Release scores"
        [data]="scores"
        index="measure"
        [series]="scoreSeries"
        [max]="5"
        locale="en-US"
      ></figure>
      <figure
        uioRadialChart
        label="Orders through the day"
        [data]="parts"
        index="part"
        [series]="partSeries"
        locale="en-US"
      ></figure>
      <figure
        uioGaugeChart
        label="Today's goals"
        [data]="goals"
        index="goal"
        value="done"
        max="target"
        shape="ring"
        locale="en-US"
      ></figure>
      <figure
        uioHistogramChart
        label="Order values in June"
        [data]="orders"
        value="value"
        group="channel"
        [bins]="{ width: 10 }"
        locale="en-US"
      ></figure>
      <figure
        uioSankeyChart
        label="Pricing page visits in June"
        [data]="flows"
        source="from"
        target="to"
        value="visits"
        locale="en-US"
      ></figure>
      <figure
        uioTreeChart
        label="Teams by who they report to"
        [data]="teams"
        index="team"
        locale="en-US"
      ></figure>
      <figure
        uioNetworkChart
        label="Ticket handoffs in June"
        [data]="agents"
        [links]="handoffs"
        index="name"
        group="shift"
        source="from"
        target="to"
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
      <figure
        uioTreemapChart
        label="Spend by team in June"
        [data]="teamSpend"
        index="team"
        value="spend"
        locale="en-US"
      ></figure>
      <figure
        uioSunburstChart
        label="Spend by team in July"
        [data]="teamSpend"
        index="team"
        value="spend"
        locale="en-US"
      ></figure>
      <figure
        uioMarimekkoChart
        label="Costs and refunds by month"
        [data]="months"
        index="month"
        [series]="series.slice(1)"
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
  protected readonly scores = [
    { measure: "Speed", v1: 3.5, v2: 4.5 },
    { measure: "Reliability", v1: 4, v2: 4.2 },
    { measure: "Ease of use", v1: 3, v2: 4 },
    { measure: "Docs", v1: 2.5, v2: 4 },
    { measure: "Support", v1: 4.5, v2: 3.5 },
  ];
  protected readonly scoreSeries = [
    { key: "v1", label: "Version 1" },
    { key: "v2", label: "Version 2" },
  ];
  protected readonly goals = [
    { goal: "Packed", done: 412, target: 500 },
    { goal: "Closed", done: 38, target: 45 },
    { goal: "Answered", done: 9, target: 12 },
  ];
  protected readonly parts = [
    { part: "Night", web: 12, app: 8 },
    { part: "Morning", web: 46, app: 31 },
    { part: "Afternoon", web: 58, app: 44 },
    { part: "Evening", web: 37, app: 52 },
  ];
  protected readonly partSeries = [
    { key: "web", label: "Web" },
    { key: "app", label: "App" },
  ];
  protected readonly stages = [
    { stage: "Visited", people: 1200 },
    { stage: "Signed up", people: 480 },
    { stage: "Paid", people: 96 },
  ];
  protected readonly prices = [
    { day: "Jun 1", open: 182, high: 186, low: 181, close: 185 },
    { day: "Jun 2", open: 185, high: 189, low: 184, close: 188 },
    { day: "Jun 3", open: 188, high: 189, low: 183, close: 184 },
    { day: "Jun 4", open: 184, high: 187, low: 182, close: 186 },
  ];
  protected readonly waits = [
    ...[12, 14, 15, 16, 18, 60].map((minutes) => ({ day: "Mon", minutes })),
    ...[8, 10, 11, 12, 13].map((minutes) => ({ day: "Tue", minutes })),
  ];
  protected readonly world = worldCountries;
  /** Rows naming their countries as world-atlas does. */
  protected readonly countries = [
    { country: "United States of America", visits: 120 },
    { country: "France", visits: 80 },
    { country: "Japan", visits: 40 },
  ];
  protected readonly orders = [
    { value: 5, channel: "Web" },
    { value: 12, channel: "Web" },
    { value: 14, channel: "Shop" },
    { value: 23, channel: "Web" },
    { value: 27, channel: "Shop" },
    { value: 31, channel: "Web" },
  ];
  protected readonly flows = [
    { from: "Search", to: "Pricing", visits: 600 },
    { from: "Social", to: "Pricing", visits: 300 },
    { from: "Pricing", to: "Trial", visits: 500 },
    { from: "Pricing", to: "Left", visits: 400 },
  ];
  protected readonly teams = [
    { team: "Studio" },
    { team: "Design", parent: "Studio" },
    { team: "Engineering", parent: "Studio" },
    { team: "Web", parent: "Engineering" },
    { team: "Native", parent: "Engineering" },
  ];
  protected readonly agents = [
    { name: "Ana", shift: "Early" },
    { name: "Bo", shift: "Early" },
    { name: "Di", shift: "Late" },
    { name: "Ed", shift: "Late" },
  ];
  protected readonly handoffs = [
    { from: "Ana", to: "Bo" },
    { from: "Di", to: "Ed" },
    { from: "Bo", to: "Di" },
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
  protected readonly teamSpend = [
    { team: "Engineering" },
    { team: "Platform", parent: "Engineering", spend: 42 },
    { team: "Product", parent: "Engineering", spend: 38 },
    { team: "Sales" },
    { team: "Field", parent: "Sales", spend: 34 },
  ];
  protected readonly composedSeries = [
    { key: "revenue", label: "Revenue", type: "bar" },
    { key: "costs", label: "Costs", type: "line" },
    { key: "refunds", label: "Refunds", type: "line", axis: "secondary" },
  ] as const;
}
