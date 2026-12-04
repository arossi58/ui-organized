import type { Meta, StoryObj } from "@storybook/react-vite";
import { Accordion, Button, Card, CardBody, Input } from "@ui-organized/react";
import type { AccordionItem } from "@ui-organized/react";
import { SplitSection } from "@ui-organized/react-blocks";

/** A drawn product screen, so the stories need no image file and render the same everywhere. */
const SCREEN =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="#eceef1"/><rect x="0" y="0" width="240" height="900" fill="#dfe2e7"/><rect x="40" y="56" width="120" height="20" rx="6" fill="#b8bec8"/><rect x="40" y="132" width="160" height="14" rx="6" fill="#c6cbd3"/><rect x="40" y="172" width="140" height="14" rx="6" fill="#c6cbd3"/><rect x="40" y="212" width="150" height="14" rx="6" fill="#c6cbd3"/><rect x="304" y="56" width="320" height="28" rx="8" fill="#b8bec8"/><rect x="304" y="132" width="264" height="150" rx="16" fill="#ffffff"/><rect x="600" y="132" width="264" height="150" rx="16" fill="#ffffff"/><rect x="896" y="132" width="264" height="150" rx="16" fill="#ffffff"/><rect x="304" y="314" width="856" height="532" rx="16" fill="#ffffff"/><polyline points="352,760 472,690 592,712 712,600 832,630 952,520 1112,470" fill="none" stroke="#8a93a1" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  );

function Screen() {
  return (
    <img
      src={SCREEN}
      alt="The orders dashboard: three totals over a chart of revenue by month"
      width={1200}
      height={900}
      style={{ borderRadius: 12 }}
    />
  );
}

const QUESTIONS: AccordionItem[] = [
  {
    value: "trial",
    title: "Is there a free trial?",
    content: "Yes, for 14 days, with every feature on.",
  },
  {
    value: "cancel",
    title: "Can I cancel at any time?",
    content: "Yes. Your plan runs to the end of the month you paid for.",
  },
  {
    value: "data",
    title: "What happens to my data?",
    content: "You can export all of it, as CSV or JSON, whenever you like.",
  },
];

function Checklist() {
  return (
    <ul className="text-default-body-medium" style={{ margin: 0, paddingInlineStart: 20 }}>
      <li>Every order, refund and payout in one list</li>
      <li>Exports to CSV on a schedule</li>
      <li>Alerts when a payout fails</li>
    </ul>
  );
}

const meta: Meta<typeof SplitSection> = {
  title: "Components/Blocks/SplitSection",
  component: SplitSection,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A heading and its content beside a piece of media. The two sit side by side once the section is 45rem wide and stack, text first, below that. The media can sit after the text, before it, or above it, and anything under the heading (a checklist, an Accordion, a form) goes in as children.",
      },
    },
  },
  argTypes: {
    mediaPosition: { control: "inline-radio", options: ["end", "start", "top"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof SplitSection>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    mediaPosition: "end",
    align: "center",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Analytics",
    title: "See every order as it happens",
    description: "Orders, refunds and payouts update live, with nothing to refresh.",
  },
  render: (args) => (
    <SplitSection
      {...args}
      media={<Screen />}
      actions={
        <>
          <Button>Start free trial</Button>
          <Button intent="secondary">See a demo</Button>
        </>
      }
    >
      <Checklist />
    </SplitSection>
  ),
};

/** The media after the text, with actions and a checklist under the heading. */
export const Default: Story = {
  render: () => (
    <SplitSection
      data-testid="split-end"
      eyebrow="Analytics"
      title="See every order as it happens"
      description="Orders, refunds and payouts update live, with nothing to refresh."
      media={<Screen />}
      actions={
        <>
          <Button>Start free trial</Button>
          <Button intent="secondary">See a demo</Button>
        </>
      }
    >
      <Checklist />
    </SplitSection>
  ),
};

/**
 * The media first on a wide section. The text still comes first in the
 * document, and first on a narrow one, so the heading leads for everyone.
 */
export const MediaStart: Story = {
  render: () => (
    <SplitSection
      data-testid="split-start"
      tone="subtle"
      mediaPosition="start"
      eyebrow="Exports"
      title="Your data, on your schedule"
      description="Send a CSV to your inbox or a bucket every morning, or pull it from the API."
      media={<Screen />}
      actions={<Button intent="secondary">Read the API docs</Button>}
    />
  ),
};

/** The media above the text at every width, for a wide screenshot. */
export const MediaTop: Story = {
  render: () => (
    <SplitSection
      data-testid="split-top"
      mediaPosition="top"
      width="md"
      eyebrow="Overview"
      title="One screen for the whole shop"
      description="Totals at the top, the trend under them, and every order a click away."
      media={<Screen />}
    />
  ),
};

/**
 * A component as the media, top-aligned: questions beside their heading. The
 * columns are size containers, so the Accordion lays out against its own.
 */
export const WithAccordion: Story = {
  render: () => (
    <SplitSection
      align="start"
      eyebrow="Questions"
      title="Before you sign up"
      description="The answers people ask for most. Anything else, ask us."
      actions={<Button intent="secondary">Contact us</Button>}
      media={<Accordion items={QUESTIONS} variant="separated" defaultValue={["trial"]} />}
    />
  ),
};

/** An inverse band with a sign-up form: the form follows the section's tone. */
export const Inverse: Story = {
  render: () => (
    <SplitSection
      data-testid="split-inverse"
      tone="inverse"
      eyebrow="Newsletter"
      title="Hear about new releases"
      description="One email when a version ships. Nothing else."
      media={
        <Card>
          <CardBody>
            <form
              onSubmit={(e) => e.preventDefault()}
              style={{ display: "flex", flexDirection: "column", gap: 16 }}
            >
              <Input label="Email address" type="email" placeholder="you@example.com" />
              <Button type="submit">Subscribe</Button>
            </form>
          </CardBody>
        </Card>
      }
    />
  ),
};
