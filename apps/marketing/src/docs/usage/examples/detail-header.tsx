import { DetailHeader } from "@ui-organized/react-blocks";
import { drawnPicture } from "../../../../../storybook/src/galleryImages";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// Drawn pictures, so the examples fetch nothing.

const picture = (
  <img
    src={drawnPicture("coast", 1600, 900)}
    alt="Teal hills by the sea"
    width={1600}
    height={900}
  />
);

export const detailHeaderExamples: UsageExampleSet = {
  cover: {
    layout: "fullscreen",
    Do: () => (
      <DetailHeader
        padding="sm"
        headingLevel={3}
        tags={["Field notes"]}
        title="A week on the coast path"
        media={picture}
      />
    ),
    // The picture is the point of the page, and the scrim and the title hide it.
    Dont: () => (
      <DetailHeader
        padding="sm"
        headingLevel={3}
        layout="cover"
        tags={["Field notes"]}
        title="A week on the coast path"
        media={picture}
      />
    ),
  },

  meta: {
    layout: "fullscreen",
    Do: () => (
      <DetailHeader
        padding="sm"
        headingLevel={3}
        title="Systems day"
        meta={[
          { label: "Date", value: "14 March" },
          { label: "Place", value: "Lisbon" },
          { label: "Price", value: "Free" },
        ]}
      />
    ),
    // Sentences in the row of facts read as a second lead.
    Dont: () => (
      <DetailHeader
        padding="sm"
        headingLevel={3}
        title="Systems day"
        meta={[
          {
            label: "Date",
            value: "Doors open on the morning of 14 March, and the first talk is at ten.",
          },
          {
            label: "Place",
            value: "Our studio in Lisbon, a short walk from the station.",
          },
        ]}
      />
    ),
  },
};
