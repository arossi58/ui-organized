import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { DotChart } from "@ui-organized/react-charts";
import { PRODUCTS, STORES, STORE_SERIES, TEXT_SIZE_ARG } from "../chartData";

const meta: Meta<typeof DotChart> = {
  title: "Components/Charts/Dot Chart",
  component: DotChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Values compared across categories, a dot for each.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof DotChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Customer satisfaction by store",
    description: "Out of 100, last year and this",
    data: STORES,
    index: "store",
    indexLabel: "Store",
    series: STORE_SERIES,
    variant: "dot",
    orientation: "horizontal",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <DotChart {...args} />
    </Card>
  ),
};

/** A dot plot: each store's score last year and this, on its row's line. The axis starts where the scores do, not at zero. */
export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <DotChart
        textSize={textSize}
        label="Customer satisfaction by store"
        description="Out of 100, last year and this"
        data={STORES}
        index="store"
        indexLabel="Store"
        series={STORE_SERIES}
        locale="en-US"
      />
    </Card>
  ),
};

/** `variant="lollipop"`: a dot on a stem from zero, a lighter bar chart for many rows. */
export const Lollipop: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <DotChart
        textSize={textSize}
        label="Units sold by product"
        description="Last month"
        data={PRODUCTS}
        index="product"
        indexLabel="Product"
        series={[{ key: "units", label: "Units sold" }]}
        variant="lollipop"
        locale="en-US"
        height={280}
      />
    </Card>
  ),
};

/** `variant="dumbbell"`: each store's two scores joined, so the change reads as the bar between them. Chicago is the one that fell. */
export const Dumbbell: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <DotChart
        textSize={textSize}
        label="Change in customer satisfaction"
        description="Out of 100, last year to this"
        data={STORES}
        index="store"
        indexLabel="Store"
        series={STORE_SERIES}
        variant="dumbbell"
        locale="en-US"
      />
    </Card>
  ),
};
