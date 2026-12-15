import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { BarChart } from "@ui-organized/react-charts";
import {
  PROFIT,
  REGIONS,
  REVENUE,
  REVENUE_SERIES,
  SHARE,
  SURVEY,
  SURVEY_SERIES,
  PALETTE_ARG,
  TEXT_SIZE_ARG,
  TRAFFIC,
  TRAFFIC_SERIES,
  USD,
} from "../chartData";

const meta: Meta<typeof BarChart> = {
  title: "Components/Charts/Bar Chart",
  component: BarChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Bars that compare amounts across categories or periods.",
      },
    },
  },
  argTypes: {
    layout: {
      control: "inline-radio",
      options: ["grouped", "stacked", "expanded", "diverging"],
    },
    orientation: { control: "inline-radio", options: ["vertical", "horizontal"] },
    textSize: TEXT_SIZE_ARG,
    palette: PALETTE_ARG,
  },
};

export default meta;
type Story = StoryObj<typeof BarChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Revenue by quarter",
    description: "Millions of US dollars",
    data: REGIONS,
    index: "region",
    indexLabel: "Region",
    series: [
      { key: "q3", label: "Q3" },
      { key: "q4", label: "Q4" },
    ],
    layout: "grouped",
    orientation: "vertical",
    valueLabels: false,
    textSize: "md",
    palette: "categorical",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart {...args} />
    </Card>
  ),
};

export const Grouped: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        textSize={textSize}
        label="Revenue by region"
        description="Millions of US dollars"
        data={REGIONS}
        index="region"
        series={[
          { key: "q3", label: "Q3" },
          { key: "q4", label: "Q4" },
        ]}
        locale="en-US"
      />
    </Card>
  ),
};

/** Stacked bars add series into one bar; only the end of the stack is rounded. */
export const Stacked: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        textSize={textSize}
        label="Revenue by month"
        data={REVENUE}
        index="month"
        series={REVENUE_SERIES.slice(0, 2)}
        layout="stacked"
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** Horizontal bars, for category names too long to sit under a column. */
export const Horizontal: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        textSize={textSize}
        label="Q4 revenue by region"
        data={REGIONS}
        index="region"
        series={[{ key: "q4", label: "Q4" }]}
        orientation="horizontal"
        locale="en-US"
      />
    </Card>
  ),
};

/** Negative values grow down from the same baseline, rounded at their own end. */
export const Negative: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        textSize={textSize}
        label="Profit by source"
        description="Thousands of US dollars"
        data={PROFIT}
        index="month"
        series={[
          { key: "product", label: "Product" },
          { key: "ads", label: "Ads" },
        ]}
        layout="stacked"
        locale="en-US"
      />
    </Card>
  ),
};

/** Each bar's value at its end, in the axis labels' type, for when the exact amounts matter. */
export const ValueLabels: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        textSize={textSize}
        label="Revenue by region"
        description="Millions of US dollars"
        data={REGIONS}
        index="region"
        series={[
          { key: "q3", label: "Q3" },
          { key: "q4", label: "Q4" },
        ]}
        valueLabels
        locale="en-US"
      />
    </Card>
  ),
};

/** Expanded bars stack each row to 100%, so the bars compare shares rather than totals. */
export const Expanded: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        textSize={textSize}
        label="Revenue mix by month"
        data={REVENUE}
        index="month"
        series={REVENUE_SERIES}
        layout="expanded"
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/**
 * Answers on a scale, either side of zero: disagreement to the left, agreement
 * to the right, and the neutral middle split across the line.
 */
export const Diverging: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        textSize={textSize}
        label="How teams rated the design system"
        description="Share of respondents"
        data={SURVEY}
        index="question"
        series={SURVEY_SERIES}
        layout="diverging"
        orientation="horizontal"
        valueFormat={SHARE}
        locale="en-US"
      />
    </Card>
  ),
};

/**
 * `textSize` at each step: `"sm"` for a dense dashboard, `"md"` (the default)
 * and `"lg"` for a chart read from further away. The axis, the value labels
 * and the legend follow it; the caption keeps its size.
 */
export const TextSizes: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 16, maxWidth: 720 }}>
      {(["sm", "md", "lg"] as const).map((size) => (
        <Card key={size} padding="md">
          <BarChart
            label={`textSize="${size}"`}
            data={REGIONS}
            index="region"
            series={[
              { key: "q3", label: "Q3" },
              { key: "q4", label: "Q4" },
            ]}
            height={180}
            textSize={size}
            locale="en-US"
          />
        </Card>
      ))}
    </div>
  ),
};

/**
 * `palette="brand"`: four shades of the brand, for a chart that should read as
 * the brand. A fifth series would continue the categorical palette.
 */
export const BrandPalette: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        textSize={textSize}
        palette="brand"
        label="Visits by source"
        data={TRAFFIC}
        index="month"
        series={TRAFFIC_SERIES}
        layout="stacked"
        locale="en-US"
      />
    </Card>
  ),
};

/**
 * `zoom` on a bar chart: the brush strip under the plot picks the months
 * drawn, and the bars widen to fill it. The table keeps all twelve.
 */
export const Zoom: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        textSize={textSize}
        label="Revenue by month"
        description="2026, in US dollars"
        data={REVENUE}
        index="month"
        series={REVENUE_SERIES}
        layout="stacked"
        valueFormat={USD}
        locale="en-US"
        zoom
        defaultZoomRange={{ from: "Apr", to: "Sep" }}
      />
    </Card>
  ),
};
