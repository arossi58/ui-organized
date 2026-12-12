import { Button, Card, PageHeader, useToastManager } from "@ui-organized/react";
import {
  AreaChart,
  BarChart,
  CandlestickChart,
  DonutChart,
  DotChart,
  LineChart,
  RadialChart,
  NetworkChart,
  WaffleChart,
  MarimekkoChart,
  SunburstChart,
  TreemapChart,
  WaterfallChart,
} from "@ui-organized/react-charts";
import { ME } from "../data";
import { useAppIcon } from "../icons";
import {
  BEST_SELLER_RATINGS,
  BOUGHT_TOGETHER,
  BUNDLE_PRODUCTS,
  CHANNEL_MIX,
  CHANNEL_SERIES,
  COMPOST_PRICE,
  COSTS,
  COST_SERIES,
  DELIVERY_MIX,
  FORECAST,
  LINES_YEAR_ON_YEAR,
  LINE_SERIES,
  NOVEMBER_BY_PRODUCT,
  NOVEMBER_CHANNEL_LINES,
  NOVEMBER_COSTS,
  NOVEMBER_PROFIT,
  QUARTER_CHANNELS,
  QUARTER_TOTAL,
  RATING_SERIES,
  SEASON,
  SEASON_SERIES,
  TOP_PRODUCTS,
} from "./ReportsPage.data";
import styles from "./ReportsPage.module.css";

/**
 * Mossway's month-end pack for its board: the quarter so far, the forecast to
 * March, and where revenue and costs come from. Every chart reads a month or
 * a quarter, never a day.
 */

const USD_WHOLE = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;
const USD_COMPACT = {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
} as const;
const compactUsd = new Intl.NumberFormat("en-US", USD_COMPACT);
const ONE_DECIMAL = { minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;

function DownloadButton() {
  const icon = useAppIcon();
  const toast = useToastManager();
  return (
    <Button
      intent="secondary"
      size="sm"
      icon={icon("download")}
      onClick={() =>
        toast.add({
          title: "Preparing the November pack",
          description: `A PDF of every report on this page, emailed to ${ME.email} in a minute or two.`,
          type: "success",
        })
      }
    >
      Download PDF
    </Button>
  );
}

export function ReportsPage() {
  return (
    <div className={styles.root}>
      <PageHeader
        title="Reports"
        description="November's month-end pack: the quarter so far, the forecast to March, and where revenue and costs come from."
        actions={<DownloadButton />}
      />

      <div className={styles.grid}>
        <Card padding="lg" className={styles.forecast}>
          <LineChart
            label="Revenue and forecast"
            description="By month, actual to November, then the forecast to March"
            data={FORECAST}
            index="month"
            indexLabel="Month"
            series={[
              { key: "actual", label: "Actual" },
              { key: "forecast", label: "Forecast" },
            ]}
            bands={[{ series: "forecast", lower: "low", upper: "high", label: "80% interval" }]}
            valueFormat={USD_COMPACT}
            locale="en-US"
            height={240}
          />
        </Card>

        <Card padding="lg" className={styles.quarter}>
          <DonutChart
            label="Q4 revenue by channel"
            description="October 1 to November 30"
            data={QUARTER_CHANNELS}
            index="channel"
            value="revenue"
            indexLabel="Channel"
            valueLabel="Revenue"
            angle="half"
            centerValue={compactUsd.format(QUARTER_TOTAL)}
            centerLabel="Q4 so far"
            valueFormat={USD_WHOLE}
            locale="en-US"
            height={160}
          />
        </Card>

        <Card padding="lg" className={styles.mix}>
          <BarChart
            label="Revenue mix by channel"
            description="Each month's revenue, as shares"
            data={CHANNEL_MIX}
            index="month"
            indexLabel="Month"
            series={CHANNEL_SERIES}
            layout="expanded"
            valueFormat={USD_WHOLE}
            locale="en-US"
            height={220}
          />
        </Card>

        <Card padding="lg" className={styles.costs}>
          <AreaChart
            label="Costs by type"
            description="By month since June"
            data={COSTS}
            index="month"
            indexLabel="Month"
            series={COST_SERIES}
            layout="stacked"
            valueFormat={USD_COMPACT}
            locale="en-US"
            height={220}
          />
        </Card>

        <Card padding="lg" className={styles.profit}>
          <WaterfallChart
            label="November, revenue to profit"
            description="Each cost taken off in turn"
            data={NOVEMBER_PROFIT}
            index="line"
            indexLabel="Line"
            value="amount"
            total="subtotal"
            valueFormat={USD_COMPACT}
            locale="en-US"
            height={240}
          />
        </Card>

        <Card padding="lg" className={styles.compost}>
          <CandlestickChart
            label="Compost buying price"
            description="Peat-free, per tonne, by month: where each month opened, closed and ranged"
            data={COMPOST_PRICE}
            index="month"
            indexLabel="Month"
            upLabel="Rose"
            downLabel="Fell"
            valueFormat={USD_WHOLE}
            locale="en-US"
            height={240}
          />
        </Card>

        <Card padding="lg" className={styles.lines}>
          <LineChart
            label="Revenue by product line"
            description="November, a year apart"
            data={LINES_YEAR_ON_YEAR}
            index="month"
            indexLabel="Month"
            series={LINE_SERIES}
            curve="linear"
            points
            endLabels
            valueFormat={USD_COMPACT}
            locale="en-US"
            height={240}
          />
        </Card>

        <Card padding="lg" className={styles.products}>
          <BarChart
            label="Best sellers"
            description="Units sold this quarter"
            data={TOP_PRODUCTS}
            index="product"
            indexLabel="Product"
            series={[{ key: "units", label: "Units" }]}
            orientation="horizontal"
            valueLabels
            locale="en-US"
            height={240}
          />
        </Card>

        <Card padding="lg" className={styles.ratings}>
          <DotChart
            label="Ratings of the best sellers"
            description="Average rating out of 5, Q3 to Q4 so far"
            data={BEST_SELLER_RATINGS}
            index="product"
            indexLabel="Product"
            series={RATING_SERIES}
            variant="dumbbell"
            valueFormat={ONE_DECIMAL}
            locale="en-US"
            height={240}
          />
        </Card>

        <Card padding="lg" className={styles.season}>
          <RadialChart
            label="Units sold through the year"
            description="By month, 2025 beside 2026 to November"
            data={SEASON}
            index="month"
            indexLabel="Month"
            series={SEASON_SERIES}
            locale="en-US"
            height={280}
          />
        </Card>

        <Card padding="lg" className={styles.bundles}>
          <NetworkChart
            label="Bought together"
            description="Products in the same order this quarter, by category: the more orders, the wider the line"
            data={BUNDLE_PRODUCTS}
            links={BOUGHT_TOGETHER}
            index="product"
            group="category"
            source="a"
            target="b"
            value="orders"
            indexLabel="Product"
            groupLabel="Category"
            valueLabel="Orders"
            linksLabel="Bought with"
            linkedToLabel="Products"
            locale="en-US"
            height={300}
          />
        </Card>

        <Card padding="lg" className={styles.delivery}>
          <WaffleChart
            label="November orders by delivery"
            description="Each square is 1% of the month's orders"
            data={DELIVERY_MIX}
            index="method"
            indexLabel="Delivery"
            value="orders"
            valueLabel="Orders"
            locale="en-US"
            height={240}
          />
        </Card>

        <Card padding="lg" className={styles.byProduct}>
          <TreemapChart
            label="November revenue by product"
            description="Each product line, and the products in it"
            data={NOVEMBER_BY_PRODUCT}
            index="item"
            indexLabel="Line or product"
            parentLabel="Line"
            value="revenue"
            valueLabel="Revenue"
            valueFormat={USD_COMPACT}
            locale="en-US"
            height={260}
          />
        </Card>

        <Card padding="lg" className={styles.costParts}>
          <SunburstChart
            label="November costs"
            description="Each type, and what it went on"
            data={NOVEMBER_COSTS}
            index="cost"
            indexLabel="Type or part"
            parentLabel="Type"
            value="amount"
            valueLabel="Cost"
            valueFormat={USD_COMPACT}
            locale="en-US"
            height={260}
          />
        </Card>

        <Card padding="lg" className={styles.channelLines}>
          <MarimekkoChart
            label="November revenue by channel"
            description="Each channel, and its product lines"
            data={NOVEMBER_CHANNEL_LINES}
            index="channel"
            indexLabel="Channel"
            series={LINE_SERIES}
            seriesLabel="Line"
            valueLabel="Revenue"
            valueFormat={USD_COMPACT}
            locale="en-US"
            height={260}
          />
        </Card>
      </div>
    </div>
  );
}
