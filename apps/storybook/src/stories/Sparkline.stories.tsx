import type { Meta, StoryObj } from "@storybook/react-vite";
import { Sparkline } from "@ui-organized/react-charts";
import { DAILY, DAILY_ORDERS } from "../chartData";

const meta: Meta<typeof Sparkline> = {
  title: "Components/Charts/Sparkline",
  component: Sparkline,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "A small trend line with no axes, sized for a Stat.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["line", "area", "bar"] },
    color: {
      control: "select",
      options: [...Array.from({ length: 14 }, (_, i) => i + 1), "other", "brand"],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Sparkline>;

export const Inspect: Story = {
  tags: ["dev"],
  args: { label: "Visits", data: DAILY, value: "visits", variant: "line", locale: "en-US" },
  render: (args) => (
    <div style={{ maxWidth: 240 }}>
      <Sparkline {...args} />
    </div>
  ),
};

export const Default: Story = {
  render: () => (
    <div style={{ maxWidth: 240 }}>
      <Sparkline label="Visits" data={DAILY} value="visits" locale="en-US" />
    </div>
  ),
};

export const Area: Story = {
  render: () => (
    <div style={{ maxWidth: 240 }}>
      <Sparkline label="Visits" data={DAILY} value="visits" variant="area" locale="en-US" />
    </div>
  ),
};

/** `variant="bar"`: a column per day from zero, for counts in separate periods, where a line would suggest values between them. */
export const Bar: Story = {
  render: () => (
    <div style={{ maxWidth: 240 }}>
      <Sparkline
        label="Orders a day"
        data={DAILY_ORDERS}
        value="orders"
        variant="bar"
        locale="en-US"
      />
    </div>
  ),
};

/** `color="brand"`: the theme's brand colour, for a sparkline that stands for the product's own number. */
export const Brand: Story = {
  render: () => (
    <div style={{ maxWidth: 240 }}>
      <Sparkline
        label="Visits"
        data={DAILY}
        value="visits"
        variant="area"
        color="brand"
        locale="en-US"
      />
    </div>
  ),
};
