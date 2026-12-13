import type { UsageGuide } from "../types.js";

export const awardsUsage: UsageGuide = {
  slug: "awards",
  codeName: "Awards",
  summary:
    "The prizes and recognition a product has won, each with its badge, title, who gave it and when. Set as a grid of badges, or a row an award with the year at the end.",
  useWhen: [
    "Showing the awards a product has won, near where a reader decides whether to trust it.",
    "A record of recognition over the years, newest first, each linking to the story behind it.",
  ],
  avoid: [
    {
      text: "The names of customers or press, where who they are is the point and not a prize.",
      instead: ["logo-cloud"],
    },
    {
      text: "A number that makes the case, such as how many teams use the product.",
      instead: ["metrics"],
    },
    {
      text: "What customers say about the product.",
      instead: ["testimonials"],
    },
  ],
  guidance: [
    {
      do: "Give every award its issuer and year, so the reader can tell who judged it and when.",
      dont: "Show a badge with only a title, so the award could be from anyone.",
      example: "issuer",
    },
    {
      do: "Set every badge in one tone, so no single award outshines the rest.",
      dont: "Mix full colour badges with muted ones, so the bright ones pull the eye.",
      example: "tone",
    },
    {
      do: "Show the three to six awards that matter most, and the list for a longer record.",
      dont: "Fill a grid with every award ever won, so none of them registers.",
    },
  ],
  accessibility: [
    "The title names the section, so it is a region a screen reader can jump to. Without a title, pass `aria-label`.",
    "Each badge is hidden from screen readers, since the title, issuer and year beside it say what it shows.",
    "An award with an `href` is one link named by its title alone, stretched over the award so a click anywhere follows it, and ringed whole on focus.",
  ],
  content: [
    "Write each title the way the issuer names the award.",
    "Give the year as the reader should see it, such as 2025.",
  ],
  related: [
    { slug: "logo-cloud", when: "the logos are customers or press, not prizes." },
    { slug: "testimonials", when: "a customer's words make the case better than a prize." },
  ],
};
