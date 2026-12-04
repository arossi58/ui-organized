import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, SectionFooter } from "@ui-organized/react";
import { FeatureGrid, type FeatureItem } from "@ui-organized/react-blocks";

/** A drawn panel, so the stories need no image file and render the same everywhere. */
const panel = (w: number, h: number, line: string) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#eceef1"/><rect x="${w * 0.08}" y="${h * 0.14}" width="${w * 0.4}" height="${h * 0.08}" rx="6" fill="#c6cbd3"/><polyline points="${line}" fill="none" stroke="#8a93a1" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  );

const WIDE = panel(800, 360, "64,300 200,240 330,260 470,170 600,190 736,110");
const SQUARE = panel(400, 360, "40,300 140,220 240,250 360,140");

const media = (src: string, alt: string, w: number, h: number) => (
  <img src={src} alt={alt} width={w} height={h} />
);

const FEATURES: FeatureItem[] = [
  {
    title: "Live totals",
    description: "Orders, refunds and payouts update as they happen, with nothing to refresh.",
    icon: "refresh-cw",
    action: { label: "How totals work", href: "#totals" },
  },
  {
    title: "Scheduled exports",
    description: "A CSV in your inbox or a bucket every morning, in the columns you choose.",
    icon: "download",
    action: { label: "Set up an export", href: "#exports" },
  },
  {
    title: "Alerts",
    description: "A message when a payout fails or a number moves past a line you set.",
    icon: "mail",
    action: { label: "Choose alerts", href: "#alerts" },
  },
  {
    title: "Roles",
    description: "Read-only seats for finance, and full access for the people who run the shop.",
    icon: "users",
  },
  {
    title: "Audit log",
    description: "Every change, who made it and when, kept for a year.",
    icon: "list",
  },
  {
    title: "Reports",
    description: "Revenue by day, week or month, compared with the period before.",
    icon: "file",
  },
];

const BENTO: FeatureItem[] = [
  {
    title: "Live totals",
    description: "Orders, refunds and payouts update as they happen.",
    media: media(WIDE, "A chart of orders over the day", 800, 360),
    span: { columns: 2 },
  },
  {
    title: "Alerts",
    description: "A message when a payout fails.",
    media: media(SQUARE, "A chart crossing an alert line", 400, 360),
    span: { rows: 2 },
  },
  {
    title: "Scheduled exports",
    description: "A CSV in your inbox every morning.",
    icon: "download",
  },
  {
    title: "Roles",
    description: "Read-only seats for finance.",
    icon: "users",
  },
  {
    title: "Reports",
    description: "Revenue by day, week or month, compared with the period before.",
    media: media(WIDE, "A chart of revenue by month", 800, 360),
    span: { columns: 3 },
  },
];

const meta: Meta<typeof FeatureGrid> = {
  title: "Components/Blocks/FeatureGrid",
  component: FeatureGrid,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A heading over a grid of features. `plain` sets each feature on the section, `cards` puts each in a Card, and `bento` uses Cards that span columns and rows. The columns step down as the section narrows, to one on a phone.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["plain", "cards", "bento"] },
    columns: { control: "inline-radio", options: [2, 3, 4] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof FeatureGrid>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "plain",
    columns: 3,
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Features",
    title: "Everything you need to run the shop",
    description: "The numbers, the exports and the alerts, in one place.",
    items: FEATURES,
  },
};

/** Icons, titles and a line each, set on the section, with a link under each of the first three. */
export const Default: Story = {
  render: () => (
    <FeatureGrid
      data-testid="features-plain"
      eyebrow="Features"
      title="Everything you need to run the shop"
      description="The numbers, the exports and the alerts, in one place."
      items={FEATURES}
    />
  ),
};

/** Each feature in a Card, on a subtle band. The links line up at the foot of each row. */
export const Cards: Story = {
  render: () => (
    <FeatureGrid
      data-testid="features-cards"
      variant="cards"
      tone="subtle"
      title="Built for the whole team"
      items={FEATURES.slice(0, 3)}
      footer={<SectionFooter actions={<Button intent="secondary">See every feature</Button>} />}
    />
  ),
};

/**
 * Cards that span columns and rows. The spans apply only once the grid shows
 * all three columns; narrower, it is two columns and then one, in the same
 * order.
 */
export const Bento: Story = {
  render: () => (
    <FeatureGrid
      data-testid="features-bento"
      variant="bento"
      eyebrow="Analytics"
      title="See the whole shop at once"
      items={BENTO}
    />
  ),
};

/** Four columns, centred: a row of short points under a centred heading. */
export const Centered: Story = {
  render: () => (
    <FeatureGrid
      data-testid="features-center"
      align="center"
      columns={4}
      title="Why teams switch"
      items={FEATURES.slice(0, 4).map(({ action: _action, ...item }) => item)}
    />
  ),
};

/** An inverse band of cards: the cards, icons and links follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <FeatureGrid
      data-testid="features-inverse"
      tone="inverse"
      variant="cards"
      columns={2}
      title="Ready when you are"
      items={FEATURES.slice(0, 2)}
    />
  ),
};
