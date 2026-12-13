import type { Meta, StoryObj } from "@storybook/react-vite";
import { Gallery } from "@ui-organized/react-blocks";
import { GALLERY_IMAGES } from "../galleryImages";

/** Drawn pictures in four shapes, so the stories fetch nothing and render the same everywhere. */
const six = GALLERY_IMAGES.slice(0, 6);

const meta: Meta<typeof Gallery> = {
  title: "Components/Blocks/Gallery",
  component: Gallery,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Images in a grid, in columns or a slide at a time, with a lightbox to see each one large.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["grid", "masonry", "carousel"] },
    columns: { control: "inline-radio", options: [2, 3, 4] },
    aspectRatio: { control: "inline-radio", options: ["square", "landscape", "portrait"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Gallery>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "grid",
    columns: 3,
    aspectRatio: "landscape",
    align: "center",
    lightbox: false,
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Gallery",
    title: "A year in the hills",
    description: "Mornings, middays and nights, from the same few ridges.",
    images: six,
  },
};

/** Six pictures cropped to one shape, three across, two across when narrow, each with its caption. */
export const Default: Story = {
  render: () => (
    <Gallery
      data-testid="gallery-grid"
      eyebrow="Gallery"
      title="A year in the hills"
      description="Mornings, middays and nights, from the same few ridges."
      images={six}
    />
  ),
};

/** Eight pictures at their own shapes, in four columns on a subtle band, under a heading at the start. */
export const Masonry: Story = {
  render: () => (
    <Gallery
      data-testid="gallery-masonry"
      variant="masonry"
      columns={4}
      tone="subtle"
      align="start"
      title="Every shape"
      images={GALLERY_IMAGES}
    />
  ),
};

/** One picture at a time on an inverse band, each a button that opens the lightbox. */
export const Carousel: Story = {
  render: () => (
    <Gallery
      data-testid="gallery-carousel"
      variant="carousel"
      tone="inverse"
      width="md"
      lightbox
      title="One at a time"
      label="Pictures of the hills"
      images={six}
    />
  ),
};

/** Square crops, four across, each a button that opens it large: the arrow keys move through them. */
export const Lightbox: Story = {
  render: () => (
    <Gallery
      data-testid="gallery-lightbox"
      lightbox
      columns={4}
      aspectRatio="square"
      title="See them large"
      description="Press a picture to open it, and the arrow keys to move through them."
      images={GALLERY_IMAGES}
    />
  ),
};
