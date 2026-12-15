import type { UsageGuide } from "../types.js";

export const reviewsUsage: UsageGuide = {
  slug: "reviews",
  codeName: "Reviews",
  summary:
    "What customers scored something and what they said about it. A summary shows the average, its stars and how the scores are spread; under or beside it, each review has its author, rating, date and words.",
  useWhen: [
    "Showing every review of a product, good and bad, with the average they add up to.",
    "A page where a reader weighs the scores before reading what people wrote.",
    "A list of reviews that grows, with a button to load more or to write one.",
  ],
  avoid: [
    {
      text: "A few chosen quotes that praise the product, with no scores to weigh.",
      instead: ["testimonials"],
    },
    {
      text: "Asking the reader for a rating of their own.",
      instead: ["rating-group"],
    },
    {
      text: "One measured value against a limit, such as storage used.",
      instead: ["meter"],
    },
  ],
  guidance: [
    {
      do: "Show the spread of scores under the average, so a reader sees how many were low.",
      dont: "Show an average alone, so a 4.6 from three people reads like a 4.6 from three hundred.",
      example: "spread",
    },
    {
      do: "Date every review, and say how many ratings the average is made of.",
      dont: "Leave the dates off, so an old complaint reads as if it were written this week.",
      example: "dated",
    },
    {
      do: "List the reviews as they are, in an order the reader can name, such as newest first.",
      dont: "Show only the five-star reviews under an average that says there are others.",
    },
    {
      do: "Write the count line yourself, plural and all, such as Based on 1 review.",
      dont: "Build the line from a number, so one rating reads as 1 reviews.",
    },
  ],
  accessibility: [
    "The title names the section, so it is a region a screen reader can jump to. Without a title, pass `aria-label`.",
    "Every rating is written out in words from `ratingLabel`. The stars are hidden from a screen reader and take no focus.",
    "Each row of the spread is a meter named by `distributionLabel`, with the number of ratings beside it.",
    "The reviews are a list of articles. A review's title is a heading one level below the section's, and its date is a `time` element.",
  ],
  content: [
    "Keep a reviewer's words as they wrote them. Shorten nothing without saying so.",
    "Write the date the way the rest of the page writes dates, and pass the same day as `dateTime`.",
    "Keep a badge to a word or two, such as Verified.",
  ],
  related: [
    { slug: "testimonials", when: "the quotes are chosen to persuade, with no average." },
    { slug: "rating-group", when: "the reader is the one giving the score." },
  ],
};
