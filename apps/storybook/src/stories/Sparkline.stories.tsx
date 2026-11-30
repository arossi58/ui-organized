import type { Meta, StoryObj } from "@storybook/react-vite";
import { Sparkline } from "@ui-organized/react-charts";
import { DAILY } from "../chartData";

const meta: Meta<typeof Sparkline> = {
  title: "Components/Charts/Sparkline",
  component: Sparkline,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A trend at a glance, with no axes or legend, made for a Stat's chart slot. Its accessible name says what it shows and where it went.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["line", "area"] },
    color: { control: "select", options: [1, 2, 3, 4, 5, 6, 7, 8, "other"] },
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
