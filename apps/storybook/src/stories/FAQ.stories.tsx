import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { FAQ, type FAQItem } from "@ui-organized/react-blocks";

const items: FAQItem[] = [
  {
    id: "free",
    question: "Is there a free plan?",
    answer:
      "Yes. The free plan covers one project and three people, with no time limit and no card to enter.",
  },
  {
    id: "change",
    question: "Can I change plans later?",
    answer:
      "At any time, from your settings. Moving up takes effect at once; moving down, at the end of the month you have paid for.",
  },
  {
    id: "cancel",
    question: "How do I cancel?",
    answer:
      "Open Settings, then Billing, and choose Cancel plan. Your work stays readable for 90 days, and you can export it whenever you like.",
  },
  {
    id: "data",
    question: "Where is my data kept?",
    answer:
      "In two data centres in the region you choose when you sign up, encrypted at rest and in transit.",
  },
  {
    id: "teams",
    question: "Do you offer a discount for larger teams?",
    answer: "From 50 people, yes. Write to us and we will put a quote together within a day.",
  },
];

const meta: Meta<typeof FAQ> = {
  title: "Components/Blocks/FAQ",
  component: FAQ,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A heading over a list of questions, each opening on its answer. `stacked` centres the heading over the questions at a reading width; `split` puts the heading, and any actions, beside them once the section is 45rem wide. Each question is a level 3 heading under the section's level 2.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["stacked", "split"] },
    accordionVariant: { control: "inline-radio", options: ["default", "bordered", "separated"] },
    multiple: { control: "boolean" },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof FAQ>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    layout: "stacked",
    accordionVariant: "default",
    multiple: true,
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Support",
    title: "Frequently asked questions",
    description: "Everything you need to know before you start.",
    items,
  },
};

/** A centred heading over the questions, with where to ask one that isn't here. */
export const Default: Story = {
  render: () => (
    <FAQ
      data-testid="faq-stacked"
      eyebrow="Support"
      title="Frequently asked questions"
      description="Everything you need to know before you start."
      items={items}
      defaultOpen={["free"]}
      footer={
        <p
          className="text-default-body-medium"
          style={{ margin: 0, textAlign: "center", color: "var(--color-content-secondary)" }}
        >
          Can&apos;t find what you&apos;re looking for?{" "}
          <Button intent="link" size="sm" href="#contact">
            Write to us
          </Button>
        </p>
      }
    />
  ),
};

/** The heading and an action beside the questions, one answer open at a time. */
export const Split: Story = {
  render: () => (
    <FAQ
      data-testid="faq-split"
      layout="split"
      tone="subtle"
      title="Questions, answered"
      description="The things people ask before they sign up. The help centre has the rest."
      actions={<Button intent="secondary">Visit the help centre</Button>}
      items={items}
      accordionVariant="separated"
      multiple={false}
      defaultOpen={["change"]}
    />
  ),
};

/** A bordered list on an inverse band. */
export const Bordered: Story = {
  render: () => (
    <FAQ
      data-testid="faq-bordered"
      tone="inverse"
      width="md"
      title="Before you start"
      items={items.slice(0, 3)}
      accordionVariant="bordered"
    />
  ),
};
