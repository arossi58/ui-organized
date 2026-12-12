import { Component } from "@angular/core";
import { UioStat, UioStatChart } from "@ui-organized/angular";
import {
  UioAreaChart,
  UioBarChart,
  UioComposedChart,
  UioDonutChart,
  UioDotChart,
  UioFunnelChart,
  UioLineChart,
  UioNetworkChart,
  UioSankeyChart,
  UioScatterChart,
  UioSparkline,
  UioTreeChart,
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
    UioSankeyChart,
    UioTreeChart,
    UioNetworkChart,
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
  protected readonly composedSeries = [
    { key: "revenue", label: "Revenue", type: "bar" },
    { key: "costs", label: "Costs", type: "line" },
    { key: "refunds", label: "Refunds", type: "line", axis: "secondary" },
  ] as const;
}
