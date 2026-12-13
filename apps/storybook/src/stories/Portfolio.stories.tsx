import type { Meta, StoryObj } from "@storybook/react-vite";
import { EmptyState } from "@ui-organized/react";
import { Portfolio, type PortfolioFilter, type PortfolioItem } from "@ui-organized/react-blocks";
import { drawnPicture, type SceneName } from "../galleryImages";

/** A drawn picture at its own shape, so the stories fetch nothing. */
const picture = (scene: SceneName, width: number, height: number, alt: string) => ({
  src: drawnPicture(scene, width, height),
  alt,
  width,
  height,
});

const FILTER: PortfolioFilter = {
  allLabel: "All work",
  categories: [
    { id: "identity", label: "Identity" },
    { id: "web", label: "Websites" },
    { id: "print", label: "Print" },
    { id: "film", label: "Film" },
  ],
};

/** Made-up projects for made-up clients. */
const ITEMS: PortfolioItem[] = [
  {
    title: "Ottermill",
    href: "#ottermill",
    description: "A new name and identity for a river-freight company.",
    image: picture("coast", 1600, 1200, "Teal hills by the sea"),
    categories: ["identity", "web"],
    tags: ["Identity", "2026"],
  },
  {
    title: "Brightfern",
    href: "#brightfern",
    description: "A shop that sells houseplants by the light they need.",
    image: picture("meadow", 1200, 1600, "Green hills under a soft sun"),
    categories: ["web"],
    tags: ["Website", "2026"],
  },
  {
    title: "Larkspur Quarterly",
    href: "#larkspur",
    description: "Four issues a year on walking, printed on recycled stock.",
    image: picture("dawn", 1600, 1600, "Hills under a pale pink dawn sky"),
    categories: ["print"],
    tags: ["Print", "2025"],
  },
  {
    title: "Tidewell",
    href: "#tidewell",
    description: "Wayfinding and a website for a harbour swimming club.",
    image: picture("day", 1600, 900, "Blue ridges under a clear sky"),
    categories: ["identity", "web"],
    tags: ["Identity", "2025"],
  },
  {
    title: "Copperleaf",
    href: "#copperleaf",
    description: "Labels, boxes and a catalogue for a small-batch tea blender.",
    image: picture("dunes", 1200, 1600, "Sand dunes in warm light"),
    categories: ["print", "identity"],
    tags: ["Packaging", "2025"],
  },
  {
    title: "Quillworks",
    href: "#quillworks",
    description: "A writing app's site, rebuilt to load in under a second.",
    image: picture("dusk", 1600, 1067, "Violet hills at dusk"),
    categories: ["web"],
    tags: ["Website", "2024"],
  },
];

const noResults = (
  <EmptyState
    size="sm"
    headingLevel={3}
    icon="search"
    title="Nothing here yet"
    description="We have not published this kind of work. Have a look at the rest."
  />
);

const meta: Meta<typeof Portfolio> = {
  title: "Components/Blocks/Portfolio",
  component: Portfolio,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Projects as cards in a grid or a masonry, with tabs to narrow them by category.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["grid", "masonry"] },
    columns: { control: "inline-radio", options: [2, 3] },
    aspectRatio: { control: "inline-radio", options: ["square", "landscape", "portrait"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Portfolio>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "grid",
    columns: 3,
    aspectRatio: "landscape",
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Work",
    title: "Selected projects",
    description: "Identities, websites and print, for people who make good things.",
    items: ITEMS,
    filter: FILTER,
    noResults,
  },
};

/** Six projects cropped to one shape, three across, under tabs that narrow them by category. */
export const Default: Story = {
  render: () => (
    <Portfolio
      data-testid="portfolio"
      eyebrow="Work"
      title="Selected projects"
      description="Identities, websites and print, for people who make good things."
      items={ITEMS}
      filter={FILTER}
      noResults={noResults}
    />
  ),
};

/** Each image at its own shape, flowing down columns on a subtle band, with no filter. */
export const Masonry: Story = {
  render: () => (
    <Portfolio
      data-testid="portfolio-masonry"
      variant="masonry"
      tone="subtle"
      title="Selected projects"
      items={ITEMS}
    />
  ),
};

/** Two columns of square images under a centred heading and centred tabs. */
export const Square: Story = {
  render: () => (
    <Portfolio
      data-testid="portfolio-square"
      columns={2}
      aspectRatio="square"
      align="center"
      width="md"
      title="Recent work"
      items={ITEMS.slice(0, 4)}
      filter={FILTER}
      noResults={noResults}
    />
  ),
};

/** What a category with no projects shows: the `noResults` slot, here an EmptyState. */
export const NoResults: Story = {
  render: () => (
    <Portfolio
      data-testid="portfolio-empty"
      title="Selected projects"
      items={ITEMS}
      filter={FILTER}
      defaultCategory="film"
      noResults={noResults}
    />
  ),
};

/** An inverse band: the cards, tags and tabs follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Portfolio
      data-testid="portfolio-inverse"
      tone="inverse"
      title="Selected projects"
      items={ITEMS.slice(0, 3)}
      filter={FILTER}
      noResults={noResults}
    />
  ),
};
