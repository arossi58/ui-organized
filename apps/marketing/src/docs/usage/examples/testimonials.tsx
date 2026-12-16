import { Testimonials, type TestimonialItem } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// Made-up people at made-up companies, so no example quotes a real customer.

const named: TestimonialItem[] = [
  {
    quote: "We shipped the redesign a month early, because nobody had to rebuild a button.",
    author: { name: "Vinny Rossi", description: "Design lead, Ottermill" },
  },
];

const anonymous: TestimonialItem[] = [
  {
    quote: "We shipped the redesign a month early, because nobody had to rebuild a button.",
    author: { name: "A happy customer" },
  },
];

const long: TestimonialItem[] = [
  {
    quote:
      "We had been meaning to redesign for two years. Every time we started, we found that each screen had its own idea of a button, and three different greys for the same border, and nobody could say which one was right. This time the components were already there, so we spent the month on the screens themselves, and we shipped the redesign a month early.",
    author: { name: "Vinny Rossi", description: "Design lead, Ottermill" },
  },
];

export const testimonialsExamples: UsageExampleSet = {
  name: {
    layout: "fullscreen",
    Do: () => <Testimonials padding="sm" headingLevel={3} title="What teams say" items={named} />,
    // No name and no company: nothing tells the reader a person said it.
    Dont: () => (
      <Testimonials padding="sm" headingLevel={3} title="What teams say" items={anonymous} />
    ),
  },

  short: {
    layout: "fullscreen",
    Do: () => <Testimonials padding="sm" headingLevel={3} title="What teams say" items={named} />,
    // The point is in the last line, under a paragraph nobody reads.
    Dont: () => <Testimonials padding="sm" headingLevel={3} title="What teams say" items={long} />,
  },
};
