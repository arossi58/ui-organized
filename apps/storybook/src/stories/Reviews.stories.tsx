import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { Reviews, type Review, type ReviewSummary } from "@ui-organized/react-blocks";

/**
 * Made-up reviewers, so the stories quote no real customer. The avatars show
 * initials rather than photos, so every render is the same.
 */
const summary: ReviewSummary = { average: 4.6, count: 128, distribution: [86, 28, 9, 3, 2] };

const reviews: Review[] = [
  {
    id: "rowan",
    author: { name: "Rowan Hale", description: "Design lead" },
    rating: 5,
    title: "Fits our theme without a fight",
    body: "We changed the tokens once and every component followed, dark mode included. Nothing had to be restyled by hand.",
    date: "3 March 2026",
    dateTime: "2026-03-03",
    badge: "Verified",
  },
  {
    id: "iris",
    author: { name: "Iris Okafor", description: "Engineer" },
    rating: 4,
    title: "The same markup in four frameworks",
    body: "Two of our teams build in different frameworks. Their pages now match, and the keyboard support is the same in both.",
    date: "21 February 2026",
    dateTime: "2026-02-21",
    badge: "Verified",
  },
  {
    id: "sam",
    author: { name: "Sam Whitby", description: "Founder" },
    rating: 3.5,
    title: "Good, with a few gaps",
    body: (
      <>
        <p>The components we needed were all there, and the docs are clear.</p>
        <p>We are still waiting on a calendar that shows a whole week.</p>
      </>
    ),
    date: "9 February 2026",
    dateTime: "2026-02-09",
  },
  {
    id: "noor",
    author: { name: "Noor Haddad", description: "Product manager" },
    rating: 5,
    body: "Set up in an afternoon.",
    date: "30 January 2026",
    dateTime: "2026-01-30",
  },
];

const meta: Meta<typeof Reviews> = {
  title: "Components/Blocks/Reviews",
  component: Reviews,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "What customers scored something and what they said: an average, how the scores are spread, and the reviews.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["stacked", "split"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    max: { control: { type: "number", min: 1, max: 10 } },
    action: { control: false },
    footer: { control: false },
    noReviews: { control: false },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Reviews>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    layout: "stacked",
    align: "center",
    max: 5,
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Reviews",
    title: "What customers say",
    summary,
    summaryLabel: "Based on 128 reviews",
    reviews,
    // Something to tab to: the stars are inert, so without it the block holds no focus at all.
    action: (
      <Button intent="secondary" href="#write">
        Write a review
      </Button>
    ),
  },
};

/** The average and the spread of scores over the reviews, in one reading column. */
export const Default: Story = {
  render: () => (
    <Reviews
      data-testid="reviews-stacked"
      eyebrow="Reviews"
      title="What customers say"
      summary={summary}
      summaryLabel="Based on 128 reviews"
      reviews={reviews}
      action={
        <Button intent="secondary" href="#write">
          Write a review
        </Button>
      }
      footer={
        <Button intent="tertiary" href="#more">
          Show more reviews
        </Button>
      }
    />
  ),
};

/** The summary beside the list, where it stays in view as the list scrolls. */
export const Split: Story = {
  render: () => (
    <Reviews
      data-testid="reviews-split"
      layout="split"
      align="start"
      tone="subtle"
      title="Rated by the people who use it"
      description="Every review is from a customer with an active plan."
      summary={summary}
      summaryLabel="Based on 128 reviews"
      reviews={reviews}
      action={
        <Button intent="secondary" href="#write">
          Write a review
        </Button>
      }
    />
  ),
};

/** The reviews alone, with no summary, on an inverse band. */
export const ListOnly: Story = {
  render: () => (
    <Reviews
      data-testid="reviews-list"
      tone="inverse"
      title="Recent reviews"
      reviews={reviews.slice(0, 3)}
    />
  ),
};

/** Nothing reviewed yet: the summary reads zero, and the list's place says so. */
export const Empty: Story = {
  render: () => (
    <Reviews
      data-testid="reviews-empty"
      title="Reviews"
      summary={{ average: 0, count: 0, distribution: [0, 0, 0, 0, 0] }}
      summaryLabel="No reviews yet"
      reviews={[]}
      noReviews={<p className="text-default-body-medium">Be the first to say how it went.</p>}
      action={
        <Button intent="primary" href="#write">
          Write a review
        </Button>
      }
    />
  ),
};
