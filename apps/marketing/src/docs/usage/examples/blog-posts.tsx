import { BlogPosts, type BlogPost } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// The posts have no cover, so two fit a card.

const post = (title: string, excerpt: string, tags: string[]): BlogPost => ({
  title,
  excerpt,
  tags,
  href: "#",
  date: "3 March 2026",
  dateTime: "2026-03-03",
  detail: "4 min read",
});

export const blogPostsExamples: UsageExampleSet = {
  excerpt: {
    layout: "fullscreen",
    Do: () => (
      <BlogPosts
        padding="sm"
        headingLevel={3}
        title="Latest posts"
        posts={[
          post(
            "A calmer way to plan the quarter",
            "One page, four questions, and a meeting short enough to keep.",
            ["Planning"],
          ),
        ]}
      />
    ),
    // The post's whole first paragraph, where a sentence would do.
    Dont: () => (
      <BlogPosts
        padding="sm"
        headingLevel={3}
        title="Latest posts"
        posts={[
          post(
            "A calmer way to plan the quarter",
            "Every quarter used to start the same way: a week of meetings, a spreadsheet nobody trusted, and a list of goals that had quietly changed by the time anyone read it. This year we tried something smaller, and it has held up better than we expected it to.",
            ["Planning"],
          ),
        ]}
      />
    ),
  },

  tags: {
    layout: "fullscreen",
    Do: () => (
      <BlogPosts
        padding="sm"
        headingLevel={3}
        title="Latest posts"
        posts={[
          post("Search now reads the way you type", "Misspellings and accents find it too.", [
            "Product",
          ]),
        ]}
      />
    ),
    // Six labels over one title.
    Dont: () => (
      <BlogPosts
        padding="sm"
        headingLevel={3}
        title="Latest posts"
        posts={[
          post("Search now reads the way you type", "Misspellings and accents find it too.", [
            "Product",
            "Search",
            "Release",
            "Engineering",
            "Updates",
            "News",
          ]),
        ]}
      />
    ),
  },
};
