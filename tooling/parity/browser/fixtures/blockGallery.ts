/**
 * The cases Gallery is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package.
 *
 * Slot content follows blockMarketing.ts's "Slot content" rules exactly:
 * `props.slots` maps a slot name to text, a present slot renders as
 * `<div class="parity-slot" data-slot="<name>">text</div>`, and an absent one
 * passes nothing. Gallery has one slot, `actions` (beside the heading).
 *
 * An image's `caption` is a string here, as in blocks-core's
 * `BlockGalleryImageData`, and every framework renders it as text: React's
 * widening of it to a node is React's own. The pictures are tiny inline SVGs,
 * so nothing is fetched, and each has a `width` and `height`, so its box is
 * the same whether or not it has decoded when a framework is captured.
 *
 * The lightbox (`lightbox: true`) adds a button around each picture and
 * nothing else until one is pressed: its Dialog is rendered only while open,
 * so these static cases capture it closed, and the browser scenarios open it.
 */
import type {
  BlockAlign,
  BlockGalleryAspectRatio,
  BlockGalleryColumns,
  BlockGalleryImageData,
  BlockGalleryVariant,
  BlockPadding,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slots: `actions` (beside the heading). */
export type GalleryCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  images: BlockGalleryImageData[];
  variant?: BlockGalleryVariant;
  columns?: BlockGalleryColumns;
  aspectRatio?: BlockGalleryAspectRatio;
  align?: BlockAlign;
  lightbox?: boolean;
  lightboxLabel?: string;
  label?: string;
  tone?: BlockTone;
  padding?: BlockPadding;
  width?: BlockWidth;
  "aria-label"?: string;
  slots?: ParitySlots;
};

/** A flat picture of one colour, `w` by `h`, as a data URI. */
const picture = (fill: string, w: number, h: number) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}'%3E%3Crect width='${w}' height='${h}' fill='%23${fill}'/%3E%3C/svg%3E`;

const image = (
  id: string,
  fill: string,
  [width, height]: [number, number],
  alt: string,
  caption?: string,
): BlockGalleryImageData => ({
  id,
  src: picture(fill, width, height),
  alt,
  width,
  height,
  ...(caption === undefined ? {} : { caption }),
});

/** Six pictures of three shapes, the last two without a caption. */
export const GALLERY_IMAGES: BlockGalleryImageData[] = [
  image("dawn", "f2d7c6", [400, 300], "Hills at dawn", "First light"),
  image("day", "cfe1ee", [300, 400], "Ridges at midday", "Midday"),
  image("meadow", "dce8d4", [400, 400], "A green meadow", "The meadow"),
  image("dusk", "cdc7e6", [400, 300], "Hills at dusk", "Dusk"),
  image("dunes", "efe1c4", [300, 400], "Sand dunes"),
  image("coast", "d1ecea", [400, 225], "The coast"),
];

const HEADING = {
  eyebrow: "Gallery",
  title: "A year in the hills",
  description: "Mornings, middays and nights, from the same few ridges.",
};

export const GALLERY_CASES: BlockCase<GalleryCaseProps>[] = [
  { name: "default", props: { ...HEADING, images: GALLERY_IMAGES } },
  // Each picture keeps its own shape; the columns are CSS columns.
  {
    name: "variant/masonry, columns/4, align/start",
    props: {
      variant: "masonry",
      columns: 4,
      align: "start",
      title: "Every shape",
      images: GALLERY_IMAGES,
    },
  },
  // The library Carousel, named by `label`, one slide at a time. Its
  // `data-inview` and page count are measured, so the browser scenario for
  // this case waits for them.
  {
    name: "variant/carousel",
    props: {
      variant: "carousel",
      title: "One at a time",
      label: "Pictures of the hills",
      images: GALLERY_IMAGES,
    },
  },
  // Each picture a button that opens a dialog; the dialog is not rendered.
  // Two columns and a square crop.
  {
    name: "lightbox, columns/2, aspectRatio/square",
    props: {
      lightbox: true,
      columns: 2,
      aspectRatio: "square",
      title: "See them large",
      images: GALLERY_IMAGES,
    },
  },
  // In a carousel, only the showing slide's button is in the tab order.
  {
    name: "variant/carousel, lightbox, aspectRatio/portrait",
    props: {
      variant: "carousel",
      lightbox: true,
      aspectRatio: "portrait",
      title: "One at a time",
      images: GALLERY_IMAGES,
    },
  },
  {
    name: "heading actions, headingLevel/3",
    props: {
      ...HEADING,
      headingLevel: 3,
      slots: { actions: "See every picture" },
      images: GALLERY_IMAGES.slice(0, 3),
    },
  },
  // No title: no SectionHeader and no `aria-labelledby`; the section is named
  // by its own `aria-label`.
  {
    name: "no title, aria-label",
    props: { "aria-label": "Pictures of the hills", images: GALLERY_IMAGES.slice(0, 4) },
  },
  {
    name: "tone/inverse",
    props: { tone: "inverse", title: "After dark", images: GALLERY_IMAGES.slice(0, 3) },
  },
];
