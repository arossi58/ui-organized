import type { UsageGuide } from "../types.js";

export const logoCloudUsage: UsageGuide = {
  slug: "logo-cloud",
  codeName: "LogoCloud",
  summary:
    "A row of logos from the customers, partners or press a product is known by, under or beside a line that says who they are. Set in a grid that wraps, or scrolling in one row.",
  useWhen: [
    "Showing the customers or partners a reader would recognise, near the top of a page.",
    "A strip of the press that has written about the product.",
  ],
  avoid: [
    {
      text: "Services a reader chooses between, such as the tools a product connects to.",
      instead: ["feature-grid"],
    },
    {
      text: "The product's own logo, which belongs in the page's header.",
      instead: ["header-nav"],
    },
  ],
  guidance: [
    {
      do: "Set every logo in one tone, so no single company stands out.",
      dont: "Mix full colour logos with grey ones, so the bright ones pull the eye.",
      example: "tone",
    },
    {
      do: "Say who the logos are in the title, such as Trusted by 4,000 teams.",
      dont: "Show a row of logos with no line, so the reader guesses whether they are customers or investors.",
      example: "say",
    },
    {
      do: "Show five to eight logos, enough to fill a row or two.",
      dont: "Show thirty logos in a wall, so none of them registers.",
    },
    {
      do: "Keep the marquee for a list too long for a row, and use the grid when the logos fit.",
      dont: "Scroll four logos that would sit still in one row.",
    },
  ],
  accessibility: [
    "Each logo is a picture named by its `name`, so a screen reader hears the company, not a file name. Give an `<img>` logo an empty `alt`.",
    "The title names the section, so it is a region a screen reader can jump to. Without a title, pass `aria-label`.",
    "In a grid the logos are a list, and a logo with an `href` is a link named by its logo.",
    "A marquee pauses while hovered and stops for readers who prefer less motion. Nothing in it takes focus, so use the grid where a keyboard must pause it.",
  ],
  content: [
    "Title it with who the logos are and how many, such as Trusted by 4,000 teams.",
    "Name each logo the way the company writes its own name.",
  ],
  related: [
    { slug: "marquee", when: "the scrolling row holds something other than logos." },
    { slug: "metrics", when: "a number says it better than a row of names." },
  ],
};
