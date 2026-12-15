import type { UsageGuide } from "../types.js";

export const portfolioUsage: UsageGuide = {
  slug: "portfolio",
  codeName: "Portfolio",
  summary:
    "A heading over projects, each a card with its image, its name, a line on the work and tags. Set in a grid cropped to one shape, or in columns at each image's own shape, under tabs that narrow the projects by category.",
  useWhen: [
    "Showing finished work, where each project leads to a page that tells its story.",
    "A body of work varied enough that a reader wants to narrow it by kind.",
    "Images of different shapes that should be seen whole, in columns with `masonry`.",
  ],
  avoid: [
    {
      text: "Pictures with no page of their own.",
      instead: ["gallery"],
    },
    {
      text: "Posts with an author and a date.",
      instead: ["blog-posts"],
    },
    {
      text: "A long directory that needs a search as well as a filter.",
      instead: ["integrations"],
    },
  ],
  guidance: [
    {
      do: "Add the filter once there is enough work that a reader would narrow it.",
      dont: "Put a row of tabs over two projects, so the filter outweighs the work.",
      example: "filter",
    },
    {
      do: "Use `masonry` when the images come in different shapes and each should be seen whole.",
      dont: "Crop a tall image to a `grid`'s one shape, cutting off its top and its foot.",
      example: "crop",
    },
    {
      do: "Pass a `noResults` that helps, such as a line and a way back to all the work.",
      dont: "List a category that holds nothing and leave its panel bare.",
    },
    {
      do: "Keep each description to a line: who it was for, or what was made.",
      dont: "Tell the project's story on its card, which belongs on the page the card leads to.",
    },
  ],
  accessibility: [
    "The projects are a list of articles, each title a heading one level below the section's. A project with an `href` is one link, its title, covering the card.",
    "The filter is a tab list in a group named by `filterLabel`, and the chosen tab's panel holds the list. The arrow keys move between tabs.",
    "After the filter changes, a polite live region reads `resultsLabel` with the number of projects left.",
    "Every image needs `alt` text that says what it shows, or an empty `alt` when the title says it all.",
  ],
  content: [
    "Name categories by the kind of work, in a word or two, so the tabs fit on one row.",
    "Use tags for facts a reader scans for, such as the year.",
  ],
  related: [
    { slug: "gallery", when: "the pictures are the point, and lead nowhere." },
    { slug: "blog-posts", when: "the entries are writing, with an author and a date." },
  ],
};
