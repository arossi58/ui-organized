import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Alert, Button, EmptyState } from "@ui-organized/react";
import {
  DashboardPanel,
  type DashboardPanelRange,
  type DashboardPanelStat,
} from "@ui-organized/react-blocks";

const range: DashboardPanelRange = {
  label: "Period",
  options: [
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" },
    { value: "12m", label: "12 months" },
  ],
};

const stats: DashboardPanelStat[] = [
  { label: "Revenue", value: "$48,200", change: "+12%", trend: "up" },
  { label: "Refunds", value: "$1,140", change: "+3%", trend: "up", sentiment: "negative" },
  { label: "Orders", value: "1,284", change: "0%", trend: "flat" },
];

const BARS: Record<string, number[]> = {
  "7d": [40, 62, 55, 78, 70, 92, 84],
  "30d": [30, 44, 38, 52, 60, 48, 66, 72, 64, 80, 76, 90],
  "12m": [20, 28, 36, 30, 44, 52, 48, 60, 68, 64, 80, 88],
};

/** The caller's own chart, drawn here so the stories need no chart package. */
function Bars({ period = "7d" }: { period?: string }) {
  const values = BARS[period] ?? BARS["7d"]!;
  return (
    <div
      role="img"
      aria-label={`Revenue by day, ${period}`}
      style={{ display: "flex", alignItems: "flex-end", gap: 8, blockSize: 200 }}
    >
      {values.map((value, index) => (
        <span
          key={index}
          style={{
            flex: 1,
            blockSize: `${value}%`,
            borderRadius: "var(--border-radius-02) var(--border-radius-02) 0 0",
            backgroundColor: "var(--color-interactive-primary-default)",
          }}
        />
      ))}
    </div>
  );
}

const ROWS = [
  { name: "Meadow print", orders: "412", revenue: "$9,888" },
  { name: "Coast print", orders: "268", revenue: "$18,224" },
  { name: "Dusk postcard set", orders: "604", revenue: "$7,248" },
];

/** The caller's own table, which runs to the card's edges with `padding="none"`. */
function Products() {
  const cell = {
    padding: "12px 20px",
    borderBlockStart: "1px solid var(--color-border-secondary)",
    textAlign: "start" as const,
  };
  return (
    <table
      className="text-default-body-medium"
      style={{ inlineSize: "100%", borderCollapse: "collapse" }}
    >
      <thead>
        <tr>
          {["Product", "Orders", "Revenue"].map((heading) => (
            <th key={heading} scope="col" style={cell}>
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {ROWS.map((row) => (
          <tr key={row.name}>
            <td style={cell}>{row.name}</td>
            <td style={cell}>{row.orders}</td>
            <td style={cell}>{row.revenue}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A page's own padding, and a width a dashboard's grid might give one panel. */
const page = { padding: 32, maxInlineSize: 720 };

const meta: Meta<typeof DashboardPanel> = {
  title: "Components/App Blocks/DashboardPanel",
  component: DashboardPanel,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "One card of a dashboard: a title, a range control and a body that is loading, empty, failed or ready.",
      },
    },
  },
  argTypes: {
    state: { control: "inline-radio", options: ["ready", "loading", "empty", "error"] },
    rangeControl: { control: "inline-radio", options: ["segmented", "select"] },
    padding: { control: "inline-radio", options: ["md", "none"] },
  },
};

export default meta;
type Story = StoryObj<typeof DashboardPanel>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    title: "Revenue",
    description: "Compared with the period before.",
    state: "ready",
    rangeControl: "segmented",
    padding: "md",
    range,
    stats,
    children: <Bars />,
  },
  decorators: [(Story) => <div style={page}>{Story()}</div>],
};

/** A chart under its figures. The panel holds the chosen range; the page would load from `onRangeChange`. */
export const Default: Story = {
  render: function Render() {
    const [period, setPeriod] = useState("7d");
    return (
      <div style={page}>
        <DashboardPanel
          data-testid="panel-default"
          title="Revenue"
          description="Compared with the period before."
          range={range}
          rangeValue={period}
          onRangeChange={setPeriod}
          stats={stats}
          actions={<Button size="sm" intent="ghost" icon="download" aria-label="Export revenue" />}
          footer={
            <Button intent="link" size="sm" href="#reports">
              View all reports
            </Button>
          }
        >
          <Bars period={period} />
        </DashboardPanel>
      </div>
    );
  },
};

/** While loading: a skeleton in a body marked busy, and the children not rendered. */
export const Loading: Story = {
  render: () => (
    <div style={page}>
      <DashboardPanel data-testid="panel-loading" title="Revenue" range={range} state="loading">
        <Bars />
      </DashboardPanel>
    </div>
  ),
};

/** Nothing to show yet: the page's own EmptyState in place of the body. */
export const Empty: Story = {
  render: () => (
    <div style={page}>
      <DashboardPanel
        data-testid="panel-empty"
        title="Revenue"
        range={range}
        state="empty"
        empty={
          <EmptyState
            size="sm"
            headingLevel={4}
            title="No sales in this period"
            description="Try a longer period."
          />
        }
      >
        <Bars />
      </DashboardPanel>
    </div>
  ),
};

/** The load failed: the page's own Alert, with a way to try again. */
export const Failed: Story = {
  render: () => (
    <div style={page}>
      <DashboardPanel
        data-testid="panel-error"
        title="Revenue"
        state="error"
        error={
          <Alert variant="error" title="Couldn't load revenue">
            Check your connection and try again.
          </Alert>
        }
        actions={
          <Button size="sm" intent="secondary">
            Try again
          </Button>
        }
      >
        <Bars />
      </DashboardPanel>
    </div>
  ),
};

/** A table that runs to the card's edges, its range folded into a select. */
export const Table: Story = {
  render: () => (
    <div style={{ ...page, maxInlineSize: 480 }}>
      <DashboardPanel
        data-testid="panel-table"
        title="Top products"
        description="By revenue."
        headingLevel={2}
        range={range}
        rangeControl="select"
        defaultRangeValue="30d"
        padding="none"
        footer={
          <Button intent="link" size="sm" href="#products">
            View all products
          </Button>
        }
      >
        <Products />
      </DashboardPanel>
    </div>
  ),
};
