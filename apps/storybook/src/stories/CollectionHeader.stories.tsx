import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Card, Tag } from "@ui-organized/react";
import { CollectionHeader, Section } from "@ui-organized/react-blocks";
import { drawnPicture } from "../galleryImages";

const CATEGORIES = [
  { id: "releases", label: "Releases" },
  { id: "guides", label: "Guides" },
  { id: "notes", label: "Field notes" },
];

const POSTS = [
  { title: "Charts in every library", category: "releases" },
  { title: "Laying out against the container", category: "guides" },
  { title: "Tokens that survive a rebrand", category: "guides" },
  { title: "What a year of parity tests taught us", category: "notes" },
];

/** One highlighted entry, as a page would pass it: a card of its own. */
const featured = (
  <Card padding="none" style={{ overflow: "hidden" }}>
    <div style={{ display: "flex", flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 18rem", minWidth: 0 }}>
        <img
          src={drawnPicture("coast", 1600, 900)}
          alt=""
          width={1600}
          height={900}
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            aspectRatio: "16 / 9",
            objectFit: "cover",
          }}
        />
      </div>
      <div
        style={{
          flex: "1 1 18rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: "var(--spacing-space-03)",
          padding: "var(--spacing-space-06)",
        }}
      >
        <Tag variant="brand" appearance="subtle">
          Featured
        </Tag>
        <h2 className="text-strong-heading-medium" style={{ margin: 0 }}>
          <a href="#charts" style={{ color: "inherit" }}>
            Charts in every library
          </a>
        </h2>
        <p
          className="text-default-body-medium"
          style={{ margin: 0, color: "var(--color-content-secondary)" }}
        >
          Twenty-six charts, one core, and the same markup in all four frameworks.
        </p>
      </div>
    </div>
  </Card>
);

const meta: Meta<typeof CollectionHeader> = {
  title: "Components/Blocks/CollectionHeader",
  component: CollectionHeader,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The top of a listing page: its heading, a featured entry, and tabs and a search that narrow the list.",
      },
    },
  },
  argTypes: {
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof CollectionHeader>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Blog",
    title: "Notes from the team",
    description: "What we shipped, how we built it, and what we would do differently.",
    categories: CATEGORIES,
    allLabel: "All posts",
    search: { placeholder: "Search posts" },
  },
};

/** The heading over a tab per category and a search box, the search at the row's end. */
export const Default: Story = {
  render: () => (
    <CollectionHeader
      data-testid="collection-header"
      eyebrow="Blog"
      title="Notes from the team"
      description="What we shipped, how we built it, and what we would do differently."
      categories={CATEGORIES}
      allLabel="All posts"
      search={{ placeholder: "Search posts" }}
    />
  ),
};

/** One highlighted entry between the heading and the controls, with an action beside the heading. */
export const Featured: Story = {
  render: () => (
    <CollectionHeader
      data-testid="collection-header-featured"
      eyebrow="Blog"
      title="Notes from the team"
      description="What we shipped, how we built it, and what we would do differently."
      actions={<Button intent="secondary">Subscribe</Button>}
      featured={featured}
      categories={CATEGORIES}
      allLabel="All posts"
      defaultCategory="guides"
      search={{ placeholder: "Search posts" }}
    />
  ),
};

/** Centred on a subtle band, the tabs over the search, for a page with a short list. */
export const Centered: Story = {
  render: () => (
    <CollectionHeader
      data-testid="collection-header-centered"
      align="center"
      tone="subtle"
      eyebrow="Careers"
      title="Open roles"
      description="Work on the tools other teams build with."
      categories={[
        { id: "design", label: "Design" },
        { id: "engineering", label: "Engineering" },
      ]}
      allLabel="All teams"
      search={{ placeholder: "Search roles" }}
    />
  ),
};

/** On an inverse band with a search alone, for a collection that has no categories. */
export const Inverse: Story = {
  render: () => (
    <CollectionHeader
      data-testid="collection-header-inverse"
      tone="inverse"
      eyebrow="Events"
      title="Meet us this season"
      description="Talks, workshops and office hours, in person and online."
      search={{ placeholder: "Search events", label: "Search events" }}
    />
  ),
};

/**
 * The header shares its state with the page's own list: the page holds the
 * category and the query, narrows its entries and says how many are left.
 */
export const WithList: Story = {
  render: function Render() {
    const [category, setCategory] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const shown = POSTS.filter(
      (post) =>
        (category == null || post.category === category) &&
        post.title.toLowerCase().includes(query.trim().toLowerCase()),
    );
    return (
      <>
        <CollectionHeader
          data-testid="collection-header-list"
          padding="sm"
          title="Notes from the team"
          categories={CATEGORIES}
          allLabel="All posts"
          category={category}
          onCategoryChange={setCategory}
          search={{ placeholder: "Search posts" }}
          query={query}
          onQueryChange={setQuery}
        />
        <Section padding="sm" aria-label="Posts">
          <p role="status" className="text-default-body-medium" data-testid="count">
            {shown.length} {shown.length === 1 ? "post" : "posts"}
          </p>
          <ul data-testid="posts" className="text-emphasis-body-large">
            {shown.map((post) => (
              <li key={post.title}>{post.title}</li>
            ))}
          </ul>
        </Section>
      </>
    );
  },
};
