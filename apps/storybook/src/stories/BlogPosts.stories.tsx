import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, EmptyState } from "@ui-organized/react";
import { BlogPosts, type BlogPost } from "@ui-organized/react-blocks";
import { drawnPicture, type SceneName } from "../galleryImages";

/** A drawn 16:9 cover, so the stories fetch nothing. Decorative: the title beside it says it all. */
const cover = (scene: SceneName) => ({
  src: drawnPicture(scene, 1600, 900),
  alt: "",
  width: 1600,
  height: 900,
});

/** Made-up posts by made-up people. The avatars show initials, so nothing is fetched. */
const POSTS: BlogPost[] = [
  {
    title: "What a year of weekly releases taught us",
    href: "#weekly-releases",
    excerpt:
      "Fifty-two releases, three rollbacks, and the checklist we would not ship without now.",
    image: cover("dawn"),
    tags: ["Engineering"],
    author: { name: "Maya Okafor" },
    date: "3 March 2026",
    dateTime: "2026-03-03",
    detail: "6 min read",
  },
  {
    title: "A calmer way to plan the quarter",
    href: "#plan-the-quarter",
    excerpt: "One page, four questions, and a meeting short enough to keep.",
    image: cover("coast"),
    tags: ["Planning", "Guides"],
    author: { name: "Jonas Lindqvist" },
    date: "24 February 2026",
    dateTime: "2026-02-24",
    detail: "4 min read",
  },
  {
    title: "Search now reads the way you type",
    href: "#search",
    excerpt: "Misspellings, accents and half-remembered names all find what you meant.",
    image: cover("meadow"),
    tags: ["Product"],
    author: { name: "Priya Raman" },
    date: "12 February 2026",
    dateTime: "2026-02-12",
    detail: "3 min read",
  },
  {
    title: "How we write a changelog people read",
    href: "#changelog",
    excerpt: "Lead with what changed for the reader, and keep the internals for the pull request.",
    image: cover("dusk"),
    tags: ["Writing"],
    author: { name: "Tomás Quintero" },
    date: "30 January 2026",
    dateTime: "2026-01-30",
    detail: "5 min read",
  },
  {
    title: "Dark mode, a year on",
    href: "#dark-mode",
    excerpt: "What we got wrong about contrast the first time, and the tokens that fixed it.",
    image: cover("night"),
    tags: ["Design"],
    author: { name: "Aiko Tanaka" },
    date: "16 January 2026",
    dateTime: "2026-01-16",
    detail: "7 min read",
  },
  {
    title: "Five small habits of a tidy backlog",
    href: "#backlog",
    excerpt: "None of them takes more than ten minutes a week.",
    image: cover("dunes"),
    tags: ["Guides"],
    author: { name: "Maya Okafor" },
    date: "8 January 2026",
    dateTime: "2026-01-08",
    detail: "4 min read",
  },
];

const meta: Meta<typeof BlogPosts> = {
  title: "Components/Blocks/BlogPosts",
  component: BlogPosts,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A list of posts as cards, as rows, or with the newest one drawn large.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["grid", "list", "featured"] },
    columns: { control: "inline-radio", options: [2, 3] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof BlogPosts>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "grid",
    columns: 3,
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Blog",
    title: "Notes from the team",
    description: "What we shipped, what we learned, and how we work.",
    posts: POSTS,
  },
};

/** Six posts as equal cards, three across, with a button under them to load more. */
export const Default: Story = {
  render: () => (
    <BlogPosts
      data-testid="blog-posts"
      eyebrow="Blog"
      title="Notes from the team"
      description="What we shipped, what we learned, and how we work."
      posts={POSTS}
      footer={<Button intent="secondary">Load more</Button>}
    />
  ),
};

/** A row a post on a subtle band: the image at the start from 45rem, and above the text below it. */
export const List: Story = {
  render: () => (
    <BlogPosts
      data-testid="blog-posts-list"
      variant="list"
      tone="subtle"
      width="md"
      title="Latest posts"
      posts={POSTS.slice(0, 3)}
    />
  ),
};

/** The newest post large, its image beside its text, over the rest in two columns. */
export const Featured: Story = {
  render: () => (
    <BlogPosts
      data-testid="blog-posts-featured"
      variant="featured"
      columns={2}
      align="center"
      eyebrow="Blog"
      title="Notes from the team"
      posts={POSTS.slice(0, 5)}
    />
  ),
};

/** Posts with no image, no author and no link: a card is whatever its post has. */
export const TextOnly: Story = {
  render: () => (
    <BlogPosts
      data-testid="blog-posts-text"
      columns={2}
      title="Release notes"
      posts={POSTS.slice(0, 4).map(({ title, excerpt, tags, date, dateTime }) => ({
        title,
        excerpt,
        tags,
        date,
        dateTime,
      }))}
    />
  ),
};

/** What an empty list shows: the `noPosts` slot, here an EmptyState. */
export const NoPosts: Story = {
  render: () => (
    <BlogPosts
      data-testid="blog-posts-empty"
      title="Notes from the team"
      posts={[]}
      noPosts={
        <EmptyState
          size="sm"
          headingLevel={3}
          icon="pencil"
          title="Nothing published yet"
          description="The first post is on its way."
        />
      }
    />
  ),
};

/** An inverse band: the cards, tags and bylines follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <BlogPosts
      data-testid="blog-posts-inverse"
      tone="inverse"
      title="Keep reading"
      posts={POSTS.slice(0, 3)}
    />
  ),
};
