import { Reviews, type Review } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// A made-up reviewer, shown by their initials, so no example quotes a real customer.

const dated: Review[] = [
  {
    author: { name: "Vinny Rossi" },
    rating: 4,
    body: "Set up in an afternoon.",
    date: "3 March 2026",
    dateTime: "2026-03-03",
  },
];

const undated: Review[] = [
  { author: { name: "Vinny Rossi" }, rating: 4, body: "Set up in an afternoon." },
];

export const reviewsExamples: UsageExampleSet = {
  spread: {
    layout: "fullscreen",
    Do: () => (
      <Reviews
        padding="sm"
        align="start"
        headingLevel={3}
        title="Reviews"
        summary={{ average: 4.6, count: 128, distribution: [86, 28, 9, 3, 2] }}
        summaryLabel="Based on 128 reviews"
        reviews={[]}
      />
    ),
    // The average alone: nothing says how many scored it low, or how many scored it at all.
    Dont: () => (
      <Reviews
        padding="sm"
        align="start"
        headingLevel={3}
        title="Reviews"
        summary={{ average: 4.6, count: 128 }}
        reviews={[]}
      />
    ),
  },

  dated: {
    layout: "fullscreen",
    Do: () => (
      <Reviews padding="sm" align="start" headingLevel={3} title="Reviews" reviews={dated} />
    ),
    // No date: the reader can't tell this week's review from one three years old.
    Dont: () => (
      <Reviews padding="sm" align="start" headingLevel={3} title="Reviews" reviews={undated} />
    ),
  },
};
