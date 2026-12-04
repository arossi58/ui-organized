import type { UsageGuide } from "../types.js";

export const sectionUsage: UsageGuide = {
  slug: "section",
  codeName: "Section",
  summary:
    "A full-width band of a marketing page: a surface, vertical padding and a centred column that every block is built on. Container is the column on its own, and Grid sets out equal columns that follow the section's width.",
  useWhen: [
    "A part of a marketing page that no block covers, such as a logo strip or a short statement.",
    "Content that has to line up with the blocks around it, at the same width and padding.",
    'One band that has to stand apart from the page, with `tone="inverse"`.',
    'A page that paints its own background, such as a colour, an image or a pattern, for the sections to sit on, with `tone="none"`.',
  ],
  avoid: [
    {
      text: "Inside an app screen, where a page header and cards already give the page its structure.",
      instead: ["page-header", "card"],
    },
    {
      text: "To box a group of related content inside a section; a card gives it a surface of its own.",
      instead: ["card"],
    },
  ],
  guidance: [
    {
      do: 'Keep `tone="inverse"` for the one band that has to stand apart, such as the closing call to action.',
      dont: "Alternate inverse and default sections down the page, so no band stands apart from the rest.",
      example: "inverse",
    },
    {
      do: "Lead each section with a SectionHeader, so the page's outline reads as its headings.",
      dont: "Start a section with cards and no heading, so a reader moving by heading skips it.",
      example: "heading",
    },
    {
      do: 'Use `width="sm"` for a section of prose or a form, so lines stay a readable length.',
      dont: "Run a paragraph across the full `lg` width, so each line is too long to follow.",
    },
    {
      do: "Wrap anything a block doesn't cover in a Section, so its edges line up with the blocks around it.",
      dont: "Write a one-off wrapper with its own padding and width, so it sits out of line with the rest of the page.",
    },
    {
      do: "Fit the blocks to a site's own column with the hooks, such as `--block-width-lg` and `--block-gutter` on the page, so every section follows.",
      dont: "Override a block's classes one section at a time, so the next section added misses the change.",
    },
  ],
  accessibility: [
    "A Section renders a `section`, which becomes a region landmark only once it has a name: point `aria-labelledby` at its heading when it belongs in the landmark list.",
    '`tone="inverse"` switches every colour token inside, so text and controls keep the contrast they have in the other mode; colours set by hand do not follow.',
    "`tone=\"none\"` keeps the text and controls in the page's colours but paints no surface behind them, so the page's own background has to give them the contrast a surface would.",
    "The layout responds to the section's width and never reorders content, so the reading order is the order on screen.",
  ],
  content: ["Write the heading as the section's point, and let the eyebrow name the topic."],
  related: [
    {
      slug: "page-header",
      when: "the section needs a heading, an eyebrow or actions: SectionHeader at size `lg`.",
    },
    { slug: "card", when: "content inside a section needs a surface of its own." },
  ],
};
