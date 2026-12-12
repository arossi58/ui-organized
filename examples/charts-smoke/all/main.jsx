// Every chart, built the way the core app is. The charts smoke checks each
// one drew (scripts/smoke-charts.expect.mjs); a new chart is added here and in
// the other three libraries' `all/` apps.
import { createRoot } from "react-dom/client";
import { Stat } from "@ui-organized/react";
import {
  AreaChart,
  BarChart,
  CandlestickChart,
  ComposedChart,
  DistributionChart,
  DonutChart,
  DotChart,
  FunnelChart,
  GaugeChart,
  HistogramChart,
  GanttChart,
  HeatmapChart,
  LineChart,
  MapChart,
  RadarChart,
  RadialChart,
  NetworkChart,
  SankeyChart,
  MarimekkoChart,
  ScatterChart,
  Sparkline,
  TreeChart,
  WaffleChart,
  SunburstChart,
  TreemapChart,
  WaterfallChart,
} from "@ui-organized/react-charts";
import { worldCountries } from "@ui-organized/charts-core/maps";
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-charts/styles";

const MONTHS = [
  { month: "Jan", revenue: 120, costs: 80, refunds: 9 },
  { month: "Feb", revenue: 140, costs: 85, refunds: 12 },
  { month: "Mar", revenue: 135, costs: 90, refunds: 8 },
  { month: "Apr", revenue: 160, costs: 95, refunds: 11 },
  { month: "May", revenue: 175, costs: 99, refunds: 10 },
  { month: "Jun", revenue: 190, costs: 104, refunds: 14 },
];
const SERIES = [
  { key: "revenue", label: "Revenue" },
  { key: "costs", label: "Costs" },
  { key: "refunds", label: "Refunds" },
];
/** A line, a band and an index line: every kind of reference. */
const REFERENCES = [
  { label: "Target", value: 200 },
  { label: "Normal costs", from: 80, to: 100 },
  { label: "Launch", axis: "index", value: "Apr" },
];
/** Revenue in bars, costs as a line, refunds against a second axis. */
const COMPOSED_SERIES = [
  { key: "revenue", label: "Revenue", type: "bar" },
  { key: "costs", label: "Costs", type: "line" },
  { key: "refunds", label: "Refunds", type: "line", axis: "secondary" },
];
/** June from revenue to profit. */
const STEPS = [
  { line: "Revenue", amount: 190 },
  { line: "Costs", amount: -104 },
  { line: "Refunds", amount: -14 },
  { line: "Profit", total: true },
];
const STAGES = [
  { stage: "Visited", people: 1200 },
  { stage: "Signed up", people: 480 },
  { stage: "Paid", people: 96 },
];
const PRICES = [
  { day: "Jun 1", open: 182, high: 186, low: 181, close: 185 },
  { day: "Jun 2", open: 185, high: 189, low: 184, close: 188 },
  { day: "Jun 3", open: 188, high: 189, low: 183, close: 184 },
  { day: "Jun 4", open: 184, high: 187, low: 182, close: 186 },
];
const WAITS = [
  ...[12, 14, 15, 16, 18, 60].map((minutes) => ({ day: "Mon", minutes })),
  ...[8, 10, 11, 12, 13].map((minutes) => ({ day: "Tue", minutes })),
];
/** Rows naming their countries as world-atlas does. */
const COUNTRIES = [
  { country: "United States of America", visits: 120 },
  { country: "France", visits: 80 },
  { country: "Japan", visits: 40 },
];
/** Two releases scored on five measures. */
const SCORES = [
  { measure: "Speed", v1: 3.5, v2: 4.5 },
  { measure: "Reliability", v1: 4, v2: 4.2 },
  { measure: "Ease of use", v1: 3, v2: 4 },
  { measure: "Docs", v1: 2.5, v2: 4 },
  { measure: "Support", v1: 4.5, v2: 3.5 },
];
const SCORE_SERIES = [
  { key: "v1", label: "Version 1" },
  { key: "v2", label: "Version 2" },
];
/** Orders in each part of the day, on the web and in the app. */
const PARTS = [
  { part: "Night", web: 12, app: 8 },
  { part: "Morning", web: 46, app: 31 },
  { part: "Afternoon", web: 58, app: 44 },
  { part: "Evening", web: 37, app: 52 },
];
const PART_SERIES = [
  { key: "web", label: "Web" },
  { key: "app", label: "App" },
];
/** Three goals, each against its own target. */
const GOALS = [
  { goal: "Packed", done: 412, target: 500 },
  { goal: "Closed", done: 38, target: 45 },
  { goal: "Answered", done: 9, target: 12 },
];
const ORDERS = [
  { value: 5, channel: "Web" },
  { value: 12, channel: "Web" },
  { value: 14, channel: "Shop" },
  { value: 23, channel: "Web" },
  { value: 27, channel: "Shop" },
  { value: 31, channel: "Web" },
];
const FLOWS = [
  { from: "Search", to: "Pricing", visits: 600 },
  { from: "Social", to: "Pricing", visits: 300 },
  { from: "Pricing", to: "Trial", visits: 500 },
  { from: "Pricing", to: "Left", visits: 400 },
];
const TEAMS = [
  { team: "Studio" },
  { team: "Design", parent: "Studio" },
  { team: "Engineering", parent: "Studio" },
  { team: "Web", parent: "Engineering" },
  { team: "Native", parent: "Engineering" },
];
const AGENTS = [
  { name: "Ana", shift: "Early" },
  { name: "Bo", shift: "Early" },
  { name: "Di", shift: "Late" },
  { name: "Ed", shift: "Late" },
];
const HANDOFFS = [
  { from: "Ana", to: "Bo" },
  { from: "Di", to: "Ed" },
  { from: "Bo", to: "Di" },
];
/** Visits by day and time of day; Tuesday evening's count is missing. */
const VISITS = [
  { day: "Mon", slot: "Morning", visits: 40 },
  { day: "Mon", slot: "Evening", visits: 90 },
  { day: "Tue", slot: "Morning", visits: 55 },
  { day: "Tue", slot: "Evening", visits: null },
];
/** Members by plan: shares that don't fall on whole squares. */
const PLANS = [
  { plan: "Annual", members: 482 },
  { plan: "Monthly", members: 315 },
  { plan: "Trial", members: 146 },
];
/** A release plan by team, in epoch ms, with a launch that ends as it starts. */
const TASKS = [
  { task: "Design", team: "Product", start: Date.UTC(2026, 2, 2), end: Date.UTC(2026, 2, 9) },
  { task: "Build", team: "Engineering", start: Date.UTC(2026, 2, 9), end: Date.UTC(2026, 2, 23) },
  { task: "Launch", team: "Engineering", start: Date.UTC(2026, 2, 24), end: Date.UTC(2026, 2, 24) },
];
const TEAM_SPEND = [
  { team: "Engineering" },
  { team: "Platform", parent: "Engineering", spend: 42 },
  { team: "Product", parent: "Engineering", spend: 38 },
  { team: "Sales" },
  { team: "Field", parent: "Sales", spend: 34 },
];
const CHANNELS = [
  { channel: "Search", visits: 52 },
  { channel: "Direct", visits: 27 },
  { channel: "Referral", visits: 21 },
];
const CAMPAIGNS = [
  { campaign: "Spring sale", channel: "Search", spend: 1200, revenue: 4800, orders: 160 },
  { campaign: "Seed swap", channel: "Social", spend: 400, revenue: 900, orders: 40 },
  { campaign: "Herb kits", channel: "Search", spend: 2600, revenue: 7100, orders: 250 },
  { campaign: "Newsletter", channel: "Email", spend: 150, revenue: 2100, orders: 90 },
];

const STORES = [
  { store: "Leeds", last: 42, now: 58 },
  { store: "Bristol", last: 61, now: 55 },
  { store: "Glasgow", last: 35, now: 49 },
];
const STORE_SERIES = [
  { key: "last", label: "Last year" },
  { key: "now", label: "This year" },
];

createRoot(document.getElementById("root")).render(
  <main>
    <LineChart
      label="Revenue by month"
      data={MONTHS}
      index="month"
      series={SERIES}
      locale="en-US"
    />
    <AreaChart
      label="Revenue and costs, month by month"
      data={MONTHS}
      index="month"
      series={SERIES.slice(0, 2)}
      references={REFERENCES}
      locale="en-US"
    />
    <BarChart
      label="Revenue and costs"
      data={MONTHS}
      index="month"
      series={SERIES.slice(0, 2)}
      layout="stacked"
      locale="en-US"
    />
    <DonutChart
      label="Visits by channel"
      data={CHANNELS}
      index="channel"
      value="visits"
      locale="en-US"
    />
    <ScatterChart
      label="Revenue against ad spend"
      data={CAMPAIGNS}
      x="spend"
      y="revenue"
      size="orders"
      group="channel"
      index="campaign"
      xLabel="Ad spend"
      yLabel="Revenue"
      locale="en-US"
    />
    <DotChart
      label="Scores by store"
      data={STORES}
      index="store"
      series={STORE_SERIES}
      variant="dumbbell"
      locale="en-US"
    />
    <ComposedChart
      label="Revenue, costs and refunds"
      data={MONTHS}
      index="month"
      series={COMPOSED_SERIES}
      locale="en-US"
    />
    <WaterfallChart
      label="Profit in June"
      data={STEPS}
      index="line"
      value="amount"
      total="total"
      locale="en-US"
    />
    <FunnelChart
      label="Sign-ups in June"
      data={STAGES}
      index="stage"
      value="people"
      locale="en-US"
    />
    <CandlestickChart label="Share price in June" data={PRICES} index="day" locale="en-US" />
    <DistributionChart
      label="Waits by day"
      data={WAITS}
      index="day"
      value="minutes"
      locale="en-US"
    />
    <MapChart
      label="Visits by country"
      topology={worldCountries}
      data={COUNTRIES}
      index="country"
      match="name"
      value="visits"
      locale="en-US"
    />
    <RadarChart
      label="Release scores"
      data={SCORES}
      index="measure"
      series={SCORE_SERIES}
      max={5}
      locale="en-US"
    />
    <RadialChart
      label="Orders through the day"
      data={PARTS}
      index="part"
      series={PART_SERIES}
      locale="en-US"
    />
    <GaugeChart
      label="Today's goals"
      data={GOALS}
      index="goal"
      value="done"
      max="target"
      shape="ring"
      locale="en-US"
    />
    <HistogramChart
      label="Order values in June"
      data={ORDERS}
      value="value"
      group="channel"
      bins={{ width: 10 }}
      locale="en-US"
    />
    <SankeyChart
      label="Pricing page visits in June"
      data={FLOWS}
      source="from"
      target="to"
      value="visits"
      locale="en-US"
    />
    <TreeChart label="Teams by who they report to" data={TEAMS} index="team" locale="en-US" />
    <NetworkChart
      label="Ticket handoffs in June"
      data={AGENTS}
      links={HANDOFFS}
      index="name"
      group="shift"
      source="from"
      target="to"
      locale="en-US"
    />
    <HeatmapChart
      label="Visits by day"
      data={VISITS}
      x="slot"
      y="day"
      value="visits"
      locale="en-US"
    />
    <WaffleChart label="Members by plan" data={PLANS} index="plan" value="members" locale="en-US" />
    <GanttChart
      label="Release plan"
      data={TASKS}
      index="task"
      start="start"
      end="end"
      group="team"
      locale="en-US"
    />
    <TreemapChart
      label="Spend by team in June"
      data={TEAM_SPEND}
      index="team"
      value="spend"
      locale="en-US"
    />
    <SunburstChart
      label="Spend by team in July"
      data={TEAM_SPEND}
      index="team"
      value="spend"
      locale="en-US"
    />
    <MarimekkoChart
      label="Costs and refunds by month"
      data={MONTHS}
      index="month"
      series={SERIES.slice(1)}
      locale="en-US"
    />
    <Stat
      label="Revenue"
      value="$190K"
      chart={
        <Sparkline label="Revenue, last 6 months" data={MONTHS} value="revenue" locale="en-US" />
      }
    />
  </main>,
);
