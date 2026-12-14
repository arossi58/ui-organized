import { useEffect, useRef, useState } from "react";
import { PageHeader, Stat } from "@ui-organized/react";
import { DashboardPanel } from "@ui-organized/react-blocks";
import {
  AreaChart,
  BarChart,
  ComposedChart,
  DistributionChart,
  DonutChart,
  FunnelChart,
  GaugeChart,
  HistogramChart,
  HeatmapChart,
  LineChart,
  MapChart,
  RadarChart,
  SankeyChart,
  ScatterChart,
  Sparkline,
} from "@ui-organized/react-charts";
import { worldCountries } from "@ui-organized/charts-core/maps";
import {
  APP_HOURS,
  BETA_SURVEY,
  CAMPAIGNS,
  CHECKOUT_FUNNEL,
  CONVERSION,
  DEVICES,
  FIGURES,
  FORTNIGHT,
  HARVESTS,
  OWNERS_BY_COUNTRY,
  NOVEMBER_TARGETS,
  ORDER_VALUES,
  POD_RANKS,
  POD_REVIEWS,
  POD_SERIES,
  REVIEWED_PODS,
  SESSION_FLOWS,
  SOURCES,
  SOURCE_WEEKS,
  SURVEY_SCALE,
  type FortnightDay,
} from "./AnalyticsPage.data";
import styles from "./AnalyticsPage.module.css";

/**
 * Mossway's analytics: where shoppers come from and what they buy on, and how
 * gardeners use their Pods once they have them. Every chart here is one the
 * Overview's period would not suit: counts by day, shares, ranks, answers,
 * spreads and places. Each sits in a DashboardPanel, which gives it its title
 * and, on the first, a choice of how many days to show.
 */

const count = new Intl.NumberFormat("en-US");
const DAY_AXIS = { month: "short", day: "numeric" } as const;
const SHARE = { style: "percent" } as const;
const RATE = { style: "percent", maximumFractionDigits: 1 } as const;
const RATE_TEXT = new Intl.NumberFormat("en-US", RATE);
const DOLLARS = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;
const rank = (value: number) => `#${value}`;
const DAYS = {
  style: "unit",
  unit: "day",
  unitDisplay: "long",
  maximumFractionDigits: 1,
} as const;
/** Each column of the sessions' flows in the order that crosses them least. */
const FLOW_ORDER = [
  ...["Email", "Social", "Search", "Referral", "Direct"],
  ...["Pod pages", "Growing guides", "Home"],
  ...["Ordered", "Left"],
];

type Trend = "up" | "down" | "flat";

function change(now: number, before: number): { delta: string; trend: Trend } {
  const pct = before ? ((now - before) / before) * 100 : 0;
  if (Math.abs(pct) < 0.05) return { delta: "0.0%", trend: "flat" };
  return {
    delta: `${pct > 0 ? "+" : "-"}${Math.abs(pct).toFixed(1)}%`,
    trend: pct > 0 ? "up" : "down",
  };
}

const METRICS: { key: keyof typeof FIGURES & keyof FortnightDay; label: string }[] = [
  { key: "sessions", label: "Store sessions" },
  { key: "orders", label: "Online orders" },
  { key: "signups", label: "New gardeners" },
  { key: "reorders", label: "Seed pod reorders" },
];

/** The spans the first panel can show, as its range control takes them. */
const SPANS = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
];

/** How long a change of span takes to "load". */
const RELOAD_MS = 500;

export function AnalyticsPage() {
  // The first panel's span: what its control shows, and the days the chart
  // draws, which follow a moment later through the panel's loading state.
  const [span, setSpan] = useState("14");
  const [days, setDays] = useState(14);
  const [loading, setLoading] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const changeSpan = (next: string) => {
    setSpan(next);
    setLoading(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setDays(Number(next));
      setLoading(false);
    }, RELOAD_MS);
  };

  const shown = CONVERSION.slice(-days);
  const recent = FORTNIGHT.slice(-days);
  const sessions = recent.reduce((n, d) => n + d.sessions, 0);
  const orders = recent.reduce((n, d) => n + d.orders, 0);

  return (
    <div className={styles.root}>
      <PageHeader
        title="Analytics"
        description="Where Mossway's shoppers come from, what they buy on, and how gardeners use their Pods."
      />

      <section className={styles.stats} aria-label="The last 14 days">
        {METRICS.map(({ key, label }) => (
          <Stat
            key={key}
            label={label}
            value={count.format(FIGURES[key].now)}
            {...change(FIGURES[key].now, FIGURES[key].before)}
            description="last 14 days, vs the 14 before"
            chart={
              <Sparkline
                label={`${label} a day, last 14 days`}
                data={FORTNIGHT}
                value={key}
                variant="bar"
                locale="en-US"
              />
            }
          />
        ))}
      </section>

      <div className={styles.grid}>
        <DashboardPanel
          className={styles.conversion}
          headingLevel={2}
          title="Store sessions and conversion"
          description={`The last ${days} days, by day: sessions, and the share of them that ordered online`}
          range={{ label: "Days shown", options: SPANS }}
          rangeValue={span}
          onRangeChange={changeSpan}
          stats={[
            { label: "Sessions", value: count.format(sessions) },
            { label: "Online orders", value: count.format(orders) },
            { label: "Conversion rate", value: RATE_TEXT.format(sessions ? orders / sessions : 0) },
          ]}
          state={loading ? "loading" : "ready"}
          skeletonHeight={240}
        >
          <ComposedChart
            label="Store sessions and conversion"
            captionVisible={false}
            data={shown}
            index="date"
            indexLabel="Day"
            indexFormat={DAY_AXIS}
            series={[
              { key: "sessions", label: "Store sessions", type: "bar" },
              { key: "conversion", label: "Conversion rate", type: "line", axis: "secondary" },
            ]}
            secondaryValueFormat={RATE}
            locale="en-US"
            height={240}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.sources}
          headingLevel={2}
          title="Store sessions by source"
          description="The last 13 weeks, by week"
        >
          <AreaChart
            label="Store sessions by source"
            captionVisible={false}
            data={SOURCE_WEEKS}
            index="date"
            indexLabel="Week of"
            indexFormat={DAY_AXIS}
            series={SOURCES}
            layout="stream"
            valueFormat={{ maximumFractionDigits: 0 }}
            locale="en-US"
            height={240}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.devices}
          headingLevel={2}
          title="Online orders by device"
          description="The last 30 days"
        >
          <DonutChart
            label="Online orders by device"
            captionVisible={false}
            data={DEVICES}
            index="device"
            value="orders"
            indexLabel="Device"
            valueLabel="Orders"
            shape="pie"
            locale="en-US"
            height={200}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.pods}
          headingLevel={2}
          title="Most-planted seed pods"
          description="Each pod's place by pods planted in the month, from the app"
        >
          <LineChart
            label="Most-planted seed pods"
            captionVisible={false}
            data={POD_RANKS}
            index="month"
            indexLabel="Month"
            series={POD_SERIES}
            valueFormat={rank}
            yDomain={[1, 5]}
            yReverse
            points
            endLabels
            locale="en-US"
            height={240}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.survey}
          headingLevel={2}
          title="How beta testers rated Pod Max"
          description="Share of the 212 answers to each statement"
        >
          <BarChart
            label="How beta testers rated Pod Max"
            captionVisible={false}
            data={BETA_SURVEY}
            index="statement"
            indexLabel="Statement"
            series={SURVEY_SCALE}
            layout="diverging"
            orientation="horizontal"
            valueFormat={SHARE}
            locale="en-US"
            height={240}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.campaigns}
          headingLevel={2}
          title="What each campaign returned"
          description="This year's campaigns, by ad spend and revenue; a larger bubble took more orders"
        >
          <ScatterChart
            label="What each campaign returned"
            captionVisible={false}
            data={CAMPAIGNS}
            x="spend"
            y="revenue"
            size="orders"
            group="channel"
            index="campaign"
            indexLabel="Campaign"
            xLabel="Ad spend"
            yLabel="Revenue"
            sizeLabel="Orders"
            groupLabel="Channel"
            xFormat={DOLLARS}
            valueFormat={DOLLARS}
            locale="en-US"
            height={280}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.checkout}
          headingLevel={2}
          title="From a session to an order"
          description="The last 14 days: sessions at each step on the way to an online order"
        >
          <FunnelChart
            label="From a session to an order"
            captionVisible={false}
            data={CHECKOUT_FUNNEL}
            index="stage"
            indexLabel="Step"
            value="sessions"
            valueLabel="Sessions"
            conversionLabel="Of the step before"
            overallLabel="Of all sessions"
            locale="en-US"
            height={280}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.harvest}
          headingLevel={2}
          title="Days to a first harvest"
          description="This year's gardens, by the seed pod they planted, from the app"
        >
          <DistributionChart
            label="Days to a first harvest"
            captionVisible={false}
            data={HARVESTS}
            index="pod"
            indexLabel="Seed pod"
            value="days"
            valueLabel="Days"
            valueFormat={DAYS}
            locale="en-US"
            height={260}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.owners}
          headingLevel={2}
          title="Pod owners by country"
          description="Per 100,000 people, in the 19 countries Mossway ships to"
        >
          <MapChart
            label="Pod owners by country"
            captionVisible={false}
            topology={worldCountries}
            data={OWNERS_BY_COUNTRY}
            index="country"
            indexLabel="Country"
            match="name"
            value="owners"
            valueLabel="Owners per 100,000"
            locale="en-US"
            height={320}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.reviews}
          headingLevel={2}
          title="How reviewers rate each Pod"
          description="Store reviews this year, average score out of 5"
        >
          <RadarChart
            label="How reviewers rate each Pod"
            captionVisible={false}
            data={POD_REVIEWS}
            index="measure"
            indexLabel="Rated on"
            series={REVIEWED_PODS}
            max={5}
            locale="en-US"
            height={280}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.targets}
          headingLevel={2}
          title="November targets"
          description="Each against its own goal"
        >
          <GaugeChart
            label="November targets"
            captionVisible={false}
            data={NOVEMBER_TARGETS}
            index="target"
            indexLabel="Target"
            value="done"
            valueLabel="Done"
            max="goal"
            maxLabel="Goal"
            shape="ring"
            locale="en-US"
            height={280}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.baskets}
          headingLevel={2}
          title="What online orders came to"
          description={`The last 14 days' ${count.format(FIGURES.orders.now)} online orders, by what each came to`}
        >
          <HistogramChart
            label="What online orders came to"
            captionVisible={false}
            data={ORDER_VALUES}
            value="value"
            valueLabel="Order value"
            measureLabel="Orders"
            group="basket"
            valueFormat={DOLLARS}
            locale="en-US"
            height={240}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.flows}
          headingLevel={2}
          title="Where the fortnight's sessions went"
          description="The last 14 days: store sessions by source, the page they landed on, and whether they ordered"
        >
          <SankeyChart
            label="Where the fortnight's sessions went"
            captionVisible={false}
            data={SESSION_FLOWS}
            source="from"
            target="to"
            value="sessions"
            nodeOrder={FLOW_ORDER}
            sourceLabel="From"
            targetLabel="To"
            valueLabel="Sessions"
            locale="en-US"
            height={300}
          />
        </DashboardPanel>

        <DashboardPanel
          className={styles.appHours}
          headingLevel={2}
          title="When gardeners open the app"
          description="The last four weeks: app sessions by day and time"
        >
          <HeatmapChart
            label="When gardeners open the app"
            captionVisible={false}
            data={APP_HOURS}
            x="slot"
            y="day"
            yLabel="Day"
            value="sessions"
            valueLabel="App sessions"
            locale="en-US"
            height={240}
          />
        </DashboardPanel>
      </div>
    </div>
  );
}
