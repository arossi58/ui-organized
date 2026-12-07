import type { UsageGuide } from "../types.js";

export const testimonialsUsage: UsageGuide = {
  slug: "testimonials",
  codeName: "Testimonials",
  summary:
    "What customers say about a product, each quote with the person who said it and their rating if there is one. Set in cards, a slide at a time, in a scrolling row, or one quote large.",
  useWhen: [
    "Letting the people who use a product make its case, in their own words.",
    "One quote strong enough to carry a section on its own, set large under a company's logo.",
    "A set of reviews a reader can browse a few at a time.",
  ],
  avoid: [
    {
      text: "A number that makes the case better than a sentence, such as how many teams use it.",
      instead: ["metrics"],
    },
    {
      text: "Asking the reader for their own rating.",
      instead: ["rating-group"],
    },
    {
      text: "Names alone, where who the customers are is the point and not what they said.",
      instead: ["logo-cloud"],
    },
  ],
  guidance: [
    {
      do: "Give each quote a name and a role, so the reader sees a person said it.",
      dont: "Sign a quote from A happy customer, which reads as made up.",
      example: "name",
    },
    {
      do: "Keep each quote to a sentence or two about what changed for them.",
      dont: "Paste a whole review, so the cards run to different lengths and nobody reads them.",
      example: "short",
    },
    {
      do: "Show three to six quotes, and the carousel when there are more.",
      dont: "Set twenty quotes in a grid that the reader scrolls past.",
    },
    {
      do: "Give every quote a rating, or none of them.",
      dont: "Show stars on some cards and not others, so the bare ones look like low scores.",
    },
  ],
  accessibility: [
    "Each quote is a figure: its words a blockquote and its author the caption, so a screen reader hears who said what.",
    "The stars are hidden from screen readers and the rating is written out instead, as Rated 4 out of 5. Change the words with `ratingLabel`.",
    "A marquee has a button that pauses it, and pauses while hovered. For readers who prefer less motion it does not move at all, and its quotes wrap into rows.",
    "The title names the section, so it is a region a screen reader can jump to. Without a title, pass `aria-label`. A carousel is named by `label`.",
  ],
  content: [
    "Quote the customer's own words. Trim a quote, but don't reword it.",
    "Give the role and company the way the person would write them, such as Design lead, Ottermill.",
  ],
  related: [
    { slug: "carousel", when: "the slides hold something other than quotes." },
    { slug: "logo-cloud", when: "the names of the customers say enough." },
  ],
};
