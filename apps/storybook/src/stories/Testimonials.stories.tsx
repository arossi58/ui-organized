import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { Testimonials, type TestimonialItem } from "@ui-organized/react-blocks";

/**
 * Made-up people at made-up companies, so the stories quote no real customer.
 * The avatars show initials rather than photos, so every render is the same.
 */
const items: TestimonialItem[] = [
  {
    quote: "We shipped the redesign a month early, because nobody had to rebuild a button.",
    author: { name: "Rowan Hale", description: "Design lead, Ottermill" },
    rating: 5,
  },
  {
    quote: "Our handoffs got quieter. Nobody asks which grey to use any more.",
    author: { name: "Iris Okafor", description: "Engineer, Tidewell" },
    rating: 5,
  },
  {
    quote: "Dark mode took an afternoon, and most of that was choosing the accent.",
    author: { name: "Sam Whitby", description: "Founder, Larkspur" },
    rating: 4,
  },
  {
    quote: "The docs answer the question before I have finished asking it.",
    author: { name: "Noor Haddad", description: "Product manager, Quillworks" },
    rating: 5,
  },
  {
    quote: "Four apps, one set of tokens. A colour change lands everywhere at once.",
    author: { name: "Theo Marsh", description: "Design systems, Brightfern" },
    rating: 5,
  },
  {
    quote: "The accessibility notes caught two mistakes in our own components.",
    author: { name: "Mina Castell", description: "Front-end lead, Copperleaf" },
    rating: 4,
  },
];

/** A drawn mark with a made-up name, in the muted text colour through `currentColor`. */
const quillworks = (
  <svg viewBox="0 0 140 32" width={140} height={32} fill="currentColor" aria-hidden="true">
    <rect x="2" y="6" width="20" height="20" rx="4" />
    <text
      x="30"
      y="22"
      fontSize="17"
      fontWeight="600"
      style={{ fontFamily: "var(--type-font-body)" }}
    >
      Quillworks
    </text>
  </svg>
);

const meta: Meta<typeof Testimonials> = {
  title: "Components/Blocks/Testimonials",
  component: Testimonials,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "What customers say, each quote with who said it and their rating. `grid` sets the quotes in cards, `carousel` a slide at a time, `marquee` in a scrolling row with a pause button, and `featured` large with no card. Each quote is a figure: a blockquote captioned by its author.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["grid", "carousel", "marquee", "featured"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    columns: { control: "inline-radio", options: [2, 3] },
    perSlide: { control: "inline-radio", options: [1, 2, 3] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Testimonials>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "grid",
    align: "center",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Testimonials",
    title: "Loved by product teams",
    description: "What the people who build with it say.",
    items,
  },
};

/** Six quotes in cards, three across, two across from md and stacked narrower. */
export const Default: Story = {
  render: () => (
    <Testimonials
      data-testid="testimonials-grid"
      eyebrow="Testimonials"
      title="Loved by product teams"
      description="What the people who build with it say."
      items={items}
    />
  ),
};

/** Two quotes to a slide, on a subtle band, with a link to every review under them. */
export const Carousel: Story = {
  render: () => (
    <Testimonials
      data-testid="testimonials-carousel"
      variant="carousel"
      perSlide={2}
      tone="subtle"
      align="start"
      title="What teams say"
      label="Customer reviews"
      items={items}
      footer={
        <p>
          <Button intent="link" size="sm" href="#reviews">
            Read every review
          </Button>
        </p>
      }
    />
  ),
};

/** The cards scrolling on an inverse band, with the button that pauses them. */
export const Marquee: Story = {
  render: () => (
    <Testimonials
      data-testid="testimonials-marquee"
      variant="marquee"
      tone="inverse"
      title="Teams everywhere"
      items={items}
    />
  ),
};

/** One quote, set large under its company's logo. */
export const Featured: Story = {
  render: () => (
    <Testimonials
      data-testid="testimonials-featured"
      variant="featured"
      aria-label="Testimonial"
      items={[{ ...items[3]!, logo: quillworks }]}
    />
  ),
};
