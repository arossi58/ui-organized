import { Gallery, type GalleryImage } from "@ui-organized/react-blocks";
import { drawnPicture } from "../../../../../storybook/src/galleryImages";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// Drawn pictures, so the examples fetch nothing.

/** Two tall pictures, each with its sun near the top and its hills at the foot. */
const tall: GalleryImage[] = [
  {
    id: "day",
    src: drawnPicture("day", 1200, 1600),
    alt: "Blue ridges under a clear sky",
    width: 1200,
    height: 1600,
  },
  {
    id: "dunes",
    src: drawnPicture("dunes", 1200, 1600),
    alt: "Sand dunes in warm light",
    width: 1200,
    height: 1600,
  },
];

const captioned = (captions: [string, string]): GalleryImage[] => [
  {
    id: "dawn",
    src: drawnPicture("dawn", 1600, 1200),
    alt: "Hills under a pale pink dawn sky",
    width: 1600,
    height: 1200,
    caption: captions[0],
  },
  {
    id: "coast",
    src: drawnPicture("coast", 1600, 1200),
    alt: "Teal hills by the sea",
    width: 1600,
    height: 1200,
    caption: captions[1],
  },
];

export const galleryExamples: UsageExampleSet = {
  crop: {
    layout: "fullscreen",
    Do: () => (
      <Gallery
        padding="sm"
        headingLevel={3}
        title="The ridges"
        aspectRatio="portrait"
        images={tall}
      />
    ),
    // Cropped wide, the sun and the foot of each picture are cut away.
    Dont: () => <Gallery padding="sm" headingLevel={3} title="The ridges" images={tall} />,
  },

  caption: {
    layout: "fullscreen",
    Do: () => (
      <Gallery
        padding="sm"
        headingLevel={3}
        title="The hills"
        images={captioned(["First light", "The coast"])}
      />
    ),
    // Every picture under a paragraph, so the grid reads as text.
    Dont: () => (
      <Gallery
        padding="sm"
        headingLevel={3}
        title="The hills"
        images={captioned([
          "We set out before dawn and walked for an hour to reach the ridge, then waited in the cold for the sun to clear the far hills.",
          "By the afternoon the wind had turned, and the light on the water changed every few minutes as the clouds came in from the sea.",
        ])}
      />
    ),
  },
};
