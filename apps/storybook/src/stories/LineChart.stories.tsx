import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useMemo, useState } from "react";
import { Button, Card } from "@ui-organized/react";
import {
  AreaChart,
  BarChart,
  LineChart,
  type ChartZoomRange,
  type LineChartProps,
} from "@ui-organized/react-charts";
import {
  DAILY,
  FORECAST,
  FORECAST_SERIES,
  RANK,
  RANKS,
  RANK_SERIES,
  REVENUE,
  REVENUE_SERIES,
  SLOPE,
  SLOPE_SERIES,
  SESSIONS,
  TRAFFIC,
  PALETTE_ARG,
  TEXT_SIZE_ARG,
  USD,
  requestsAt,
} from "../chartData";

const meta: Meta<typeof LineChart> = {
  title: "Components/Charts/Line Chart",
  component: LineChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Lines that show how values change over time.",
      },
    },
  },
  argTypes: {
    textSize: TEXT_SIZE_ARG,
    palette: PALETTE_ARG,
    curve: { control: "inline-radio", options: ["monotone", "linear", "step"] },
    legend: { control: "inline-radio", options: ["auto", true, false] },
    view: { control: "inline-radio", options: ["chart", "table"] },
    defaultView: { control: "inline-radio", options: ["chart", "table"] },
  },
};

export default meta;
type Story = StoryObj<typeof LineChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Revenue by month",
    description: "2026, in US dollars",
    data: REVENUE,
    index: "month",
    indexLabel: "Month",
    series: REVENUE_SERIES,
    valueFormat: USD,
    locale: "en-US",
    curve: "monotone",
    points: false,
    endLabels: false,
    yReverse: false,
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart {...args} />
    </Card>
  ),
};

export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        label="Revenue by month"
        description="2026, in US dollars"
        data={REVENUE}
        index="month"
        indexLabel="Month"
        series={REVENUE_SERIES}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** One series needs no legend: the label already names it. Dates on the index get a time axis. */
export const SingleSeries: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        label="Daily visits"
        description="November 2026"
        data={DAILY}
        index="day"
        indexLabel="Day"
        indexFormat={{ month: "short", day: "numeric", timeZone: "UTC" }}
        series={[{ key: "visits", label: "Visits" }]}
        locale="en-US"
      />
    </Card>
  ),
};

/** A target line and a band to read the data against, each named on the plot and listed under the table. */
export const References: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        label="Subscription revenue by month"
        description="2026, in US dollars"
        data={REVENUE}
        index="month"
        indexLabel="Month"
        series={[REVENUE_SERIES[0]!]}
        references={[
          { label: "Target", value: 32_000 },
          { label: "Summer promotion", axis: "index", from: "Jun", to: "Aug" },
        ]}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** A hidden series leaves the legend struck through; the others keep their colours. */
export const HiddenSeries: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        label="Revenue by month"
        data={REVENUE}
        index="month"
        series={REVENUE_SERIES}
        defaultHiddenSeries={["services"]}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** The same data as a table, in the plot's place. It is always in the page for screen readers. */
export const TableView: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        label="Revenue by month"
        data={REVENUE.slice(0, 6)}
        index="month"
        indexLabel="Month"
        series={REVENUE_SERIES}
        defaultView="table"
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** Reloading keeps the chart already drawn, dimmed, so nothing jumps while new data arrives. */
export const Loading: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        label="Revenue by month"
        data={REVENUE}
        index="month"
        series={REVENUE_SERIES}
        loading
      />
    </Card>
  ),
};

/** A first load, with nothing to draw yet, shows a skeleton at the plot's height. */
export const FirstLoad: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        label="Revenue by month"
        data={[]}
        index="month"
        series={REVENUE_SERIES}
        loading
        textSize={textSize}
      />
    </Card>
  ),
};

export const Empty: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        label="Revenue by month"
        data={[]}
        index="month"
        series={REVENUE_SERIES}
        textSize={textSize}
      />
    </Card>
  ),
};

/** Two columns, each region's first and last value joined: a slope chart, where the angle is the change. */
export const Slope: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <LineChart
        textSize={textSize}
        label="Revenue by region, Q3 to Q4"
        description="Millions of US dollars"
        data={SLOPE}
        index="quarter"
        series={SLOPE_SERIES}
        curve="linear"
        points
        endLabels
        locale="en-US"
      />
    </Card>
  ),
};

/** Ranks over time, first place at the top: a bump chart, which shows who overtook whom. */
export const Bump: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        label="Templates ranked by installs"
        description="First half of 2026"
        data={RANKS}
        index="month"
        indexLabel="Month"
        series={RANK_SERIES}
        valueFormat={RANK}
        yDomain={[1, 5]}
        yReverse
        points
        endLabels
        locale="en-US"
      />
    </Card>
  ),
};

/** A forecast with its range: the band is the interval the forecast expects to fall in, widening as it looks further ahead. */
export const Uncertainty: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        label="Subscription revenue and forecast"
        description="2026, in US dollars"
        data={FORECAST}
        index="month"
        indexLabel="Month"
        series={FORECAST_SERIES}
        bands={[{ series: "forecast", lower: "low", upper: "high", label: "80% interval" }]}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** The span a live line keeps: its last 30 rows. */
const LIVE_SPAN = 30;

function LiveLine({ textSize }: Pick<LineChartProps, "textSize">) {
  // Seconds of data so far; the chart draws the last 30 of them.
  const [seconds, setSeconds] = useState(LIVE_SPAN);
  // Paused until asked: a chart that updates on its own needs a way to stop it.
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setSeconds((n) => n + 1), 1_000);
    return () => clearInterval(timer);
  }, [playing]);
  const data = useMemo(
    () =>
      Array.from({ length: Math.min(seconds, 120) }, (_, i) =>
        requestsAt(seconds - Math.min(seconds, 120) + i),
      ),
    [seconds],
  );
  return (
    <Card padding="md" style={{ maxWidth: 720, display: "grid", gap: 12, justifyItems: "start" }}>
      <LineChart
        textSize={textSize}
        label="Requests per second"
        description="The last 30 seconds"
        data={data}
        index="time"
        indexLabel="Time"
        indexFormat={{
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hourCycle: "h23",
          timeZone: "UTC",
        }}
        series={[{ key: "requests", label: "Requests" }]}
        window={LIVE_SPAN}
        locale="en-US"
        style={{ justifySelf: "stretch" }}
      />
      <Button intent="secondary" size="sm" onClick={() => setPlaying((p) => !p)}>
        {playing ? "Pause updates" : "Start updates"}
      </Button>
    </Card>
  );
}

/**
 * A live line: rows arrive once a second and `window` keeps the last 30. It
 * starts paused, and the button pauses it again.
 */
export const Live: Story = {
  render: ({ textSize }) => <LiveLine textSize={textSize} />,
};

/** `palette="brand"`: each series a shade of the brand, for a chart that should read as the brand. */
export const BrandPalette: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        palette="brand"
        label="Revenue by month"
        description="2026, in US dollars"
        data={REVENUE}
        index="month"
        indexLabel="Month"
        series={REVENUE_SERIES}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/**
 * `syncId`: three small multiples over the same months. Hover or step through
 * one and the others read out the same month; the traffic chart starts in
 * July, so before then it shows nothing.
 */
export const LinkedCursors: Story = {
  render: ({ textSize }) => (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        gap: 16,
        maxWidth: 1080,
      }}
    >
      <Card padding="md">
        <LineChart
          textSize={textSize}
          syncId="linked-months"
          label="Revenue"
          data={REVENUE}
          index="month"
          indexLabel="Month"
          series={REVENUE_SERIES.slice(0, 2)}
          valueFormat={USD}
          locale="en-US"
          height={200}
        />
      </Card>
      <Card padding="md">
        <BarChart
          textSize={textSize}
          syncId="linked-months"
          label="Sessions"
          data={SESSIONS}
          index="month"
          indexLabel="Month"
          series={[{ key: "sessions", label: "Sessions" }]}
          locale="en-US"
          height={200}
        />
      </Card>
      <Card padding="md">
        <AreaChart
          textSize={textSize}
          syncId="linked-months"
          label="Traffic"
          description="From July"
          data={TRAFFIC.slice(6)}
          index="month"
          indexLabel="Month"
          series={[
            { key: "search", label: "Search" },
            { key: "email", label: "Email" },
          ]}
          locale="en-US"
          height={200}
        />
      </Card>
    </div>
  ),
};

/**
 * `exportable`: SVG and PNG buttons after the table toggle save the chart as a
 * reader sees it, its label as a title, its legend and its plot. The file is
 * named after the label (`revenue-by-month.svg`) unless `exportFilename` says
 * otherwise.
 */
export const Exportable: Story = {
  args: { defaultView: "chart" },
  render: ({ textSize, defaultView }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        defaultView={defaultView}
        exportable
        label="Revenue by month"
        description="2026, in US dollars"
        data={REVENUE}
        index="month"
        indexLabel="Month"
        series={REVENUE_SERIES}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

const DAY = { month: "short", day: "numeric", timeZone: "UTC" } as const;
const dayText = (d: unknown) => new Intl.DateTimeFormat("en-US", DAY).format(d as Date);

/**
 * `zoom`: drag the brush strip's handles or its selection, hold Ctrl or Cmd and
 * turn the wheel over the plot, or focus the plot and press `+`, `-` and `0`.
 * Reset zoom shows every day again; the table keeps all thirty.
 */
export const Zoom: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        textSize={textSize}
        label="Daily visits"
        description="November 2026"
        data={DAILY}
        index="day"
        indexLabel="Day"
        indexFormat={DAY}
        series={[{ key: "visits", label: "Visits" }]}
        locale="en-US"
        zoom
        defaultZoomRange={{ from: DAILY[9]!.day, to: DAILY[23]!.day }}
      />
    </Card>
  ),
};

function ControlledZoom({ textSize }: Pick<LineChartProps, "textSize">) {
  const [range, setRange] = useState<ChartZoomRange | null>(null);
  const last = (days: number) => ({ from: DAILY[DAILY.length - days]!.day, to: DAILY.at(-1)!.day });
  return (
    <Card padding="md" style={{ maxWidth: 720, display: "grid", gap: 12 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <Button intent="secondary" size="sm" onClick={() => setRange(last(7))}>
          Last 7 days
        </Button>
        <Button intent="secondary" size="sm" onClick={() => setRange(last(14))}>
          Last 14 days
        </Button>
        <Button intent="secondary" size="sm" onClick={() => setRange(null)}>
          All
        </Button>
        <output data-testid="zoom-range" style={{ marginInlineStart: "auto" }}>
          {range ? `${dayText(range.from)} to ${dayText(range.to)}` : "Every day"}
        </output>
      </div>
      <LineChart
        textSize={textSize}
        label="Daily visits"
        description="November 2026"
        data={DAILY}
        index="day"
        indexLabel="Day"
        indexFormat={DAY}
        series={[{ key: "visits", label: "Visits" }]}
        locale="en-US"
        zoom
        zoomRange={range}
        onZoomRangeChange={setRange}
      />
    </Card>
  );
}

/**
 * A controlled range: `zoomRange` and `onZoomRangeChange`, here also set from
 * buttons beside the chart. The brush, the wheel and the keys ask; the page
 * decides.
 */
export const ZoomControlled: Story = {
  render: ({ textSize }) => <ControlledZoom textSize={textSize} />,
};
