import type { UsageGuide } from "../types.js";

export const blogPostsUsage: UsageGuide = {
  slug: "blog-posts",
  codeName: "BlogPosts",
  summary:
    "A heading over a list of posts, each a card with its picture, tags, title, excerpt and byline. Set as equal cards, as a row each, or with the first post drawn large. A card is one link to its post.",
  useWhen: [
    "The index of a blog or a news page, where each entry leads to a page of its own.",
    "A few recent posts at the foot of another page, to keep a reader going.",
    "Leading with one post, with `featured`, when the newest matters more than the rest.",
  ],
  avoid: [
    {
      text: "The text of a single post.",
      instead: ["prose"],
    },
    {
      text: "Projects a reader narrows by category.",
      instead: ["portfolio"],
    },
    {
      text: "Pictures that lead nowhere and need no title.",
      instead: ["gallery"],
    },
    {
      text: "The features of a product, each an icon and a line.",
      instead: ["feature-grid"],
    },
  ],
  guidance: [
    {
      do: "Keep each excerpt to a sentence or two that says what the post is about.",
      dont: "Paste the post's first paragraph into the excerpt, so each card is a wall of text.",
      example: "excerpt",
    },
    {
      do: "Give a post one or two tags that name its topic.",
      dont: "Stack six tags over a title, so the labels outweigh the post they describe.",
      example: "tags",
    },
    {
      do: "Pass the page of posts you want shown, and put a Pagination or a button in `footer`.",
      dont: "Hand the block every post ever written and expect it to page or sort them.",
    },
    {
      do: "Pass a `noPosts` that says what is coming, for a list that can be empty.",
      dont: "Leave a heading over nothing, so the reader wonders whether the page broke.",
    },
  ],
  accessibility: [
    "The posts are a list of articles, so a screen reader hears how many there are. Each title is a heading one level below the section's.",
    "A post with an `href` is one link, its title, stretched over the card: one tab stop, named by the title alone.",
    "Give a cover an empty `alt` when the title says it all, and a `dateTime` with each date, so it is marked up as a time.",
    "The title names the section, or `aria-label` without one.",
  ],
  content: [
    "Write titles that say what the post is about. A reader scans them before anything else.",
    "Write each date as you want it shown. The block formats nothing.",
  ],
  related: [
    { slug: "pagination", when: "the list runs to more than one page. Put it in `footer`." },
    { slug: "portfolio", when: "the entries are projects, narrowed by category." },
  ],
};
