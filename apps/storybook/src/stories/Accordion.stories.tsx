import type { Meta, StoryObj } from "@storybook/react-vite";
import { Accordion } from "@ui-organized/react";
import type { AccordionItem } from "@ui-organized/react";

const ITEMS: AccordionItem[] = [
  {
    value: "what",
    title: "What is this design system?",
    content: "A React component library built on Ark UI primitives, themed with design tokens.",
  },
  {
    value: "how",
    title: "How do I install it?",
    content: "Add @ui-organized/react and import the stylesheet once at your app root.",
  },
  {
    value: "themes",
    title: "Does it support dark mode?",
    content: "Yes. Toggle the data-theme attribute and every component re-themes instantly.",
    disabled: false,
  },
];

const meta: Meta<typeof Accordion> = {
  title: "Components/Disclosure/Accordion",
  component: Accordion,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A vertically stacked set of expandable panels.",
      },
    },
  },
  argTypes: {
    variant: { control: "select", options: ["default", "bordered", "separated"] },
    size: { control: "select", options: ["sm", "md", "lg"] },
    multiple: { control: "boolean" },
    headingLevel: { control: "select", options: [2, 3, 4, 5, 6] },
  },
};

export default meta;
type Story = StoryObj<typeof Accordion>;

export const Inspect: Story = {
  tags: ["dev"],
  render: (args) => (
    <div style={{ width: 480 }}>
      <Accordion {...args} />
    </div>
  ),
  args: { items: ITEMS, multiple: true, variant: "default", size: "md", defaultValue: ["what"] },
};

export const HeadingLevel: Story = {
  render: () => (
    <section style={{ width: 480 }} aria-labelledby="accordion-billing">
      <h3
        id="accordion-billing"
        className="text-emphasis-heading-small"
        style={{ margin: "0 0 var(--spacing-space-04)" }}
      >
        Billing
      </h3>
      <Accordion
        items={[
          {
            value: "when",
            title: "When am I charged?",
            content: "On the first of each month, for the month ahead.",
          },
          {
            value: "change",
            title: "Can I change plans?",
            content: "Any time. The difference is prorated to the day.",
          },
        ]}
        headingLevel={4}
        defaultValue={["when"]}
      />
    </section>
  ),
  parameters: {
    docs: {
      source: {
        code: `{/* Each item's heading sits one level below the one the accordion is under. */}
<h3>Billing</h3>
<Accordion items={BILLING} headingLevel={4} />`,
      },
    },
  },
};

export const Variants: Story = {
  render: () => (
    <div style={{ width: 480, display: "flex", flexDirection: "column", gap: 24 }}>
      {(["default", "bordered", "separated"] as const).map((variant) => (
        <Accordion
          key={variant}
          // Each panel is a `region` landmark named by its trigger, so three
          // accordions sharing one item list put three identically-named
          // landmarks on the page and a screen reader's landmark list becomes
          // useless. Naming the items per variant is what the demo meant anyway
          // — it is showing three different variants.
          items={ITEMS.map((item) => ({
            ...item,
            value: `${variant}-${item.value}`,
            title: `${item.title} (${variant})`,
          }))}
          variant={variant}
          defaultValue={[`${variant}-what`]}
        />
      ))}
    </div>
  ),
};
