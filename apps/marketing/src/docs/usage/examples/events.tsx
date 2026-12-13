import { EmptyState } from "@ui-organized/react";
import { Events, type EventItem } from "@ui-organized/react-blocks";
import { drawnPicture } from "../../../../../storybook/src/galleryImages";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// Drawn pictures, so the examples fetch nothing.

const picture = (scene: Parameters<typeof drawnPicture>[0]) => ({
  src: drawnPicture(scene, 1600, 900),
  alt: "",
  width: 1600,
  height: 900,
});

const studio: EventItem = {
  title: "Open studio evening",
  href: "#open-studio",
  day: "14",
  month: "Mar",
  date: "14 March 2026, 18:00",
  dateTime: "2026-03-14T18:00",
  location: "Lisbon studio",
};

const workshop: EventItem = {
  title: "Theming from tokens",
  href: "#theming",
  day: "2",
  month: "Apr",
  date: "2 April 2026, 16:00",
  dateTime: "2026-04-02T16:00",
  location: "Online",
};

export const eventsExamples: UsageExampleSet = {
  date: {
    layout: "fullscreen",
    Do: () => (
      <Events padding="sm" headingLevel={3} title="Coming up" events={[studio, workshop]} />
    ),
    // The date block is hidden from a screen reader, and "14 Mar" has no year or hour.
    Dont: () => (
      <Events
        padding="sm"
        headingLevel={3}
        title="Coming up"
        events={[
          { ...studio, date: "14 Mar", dateTime: undefined },
          { ...workshop, date: "2 Apr", dateTime: undefined },
        ]}
      />
    ),
  },

  cards: {
    layout: "fullscreen",
    Do: () => (
      <Events
        padding="sm"
        headingLevel={3}
        title="Coming up"
        variant="cards"
        events={[
          { ...studio, image: picture("dusk") },
          { ...workshop, image: picture("coast") },
        ]}
      />
    ),
    // One card with a picture and one without: the pair reads as half loaded.
    Dont: () => (
      <Events
        padding="sm"
        headingLevel={3}
        title="Coming up"
        variant="cards"
        events={[{ ...studio, image: picture("dusk") }, workshop]}
      />
    ),
  },

  empty: {
    layout: "fullscreen",
    Do: () => (
      <Events
        padding="sm"
        headingLevel={3}
        title="Coming up"
        events={[]}
        noEvents={
          <EmptyState
            size="sm"
            headingLevel={4}
            icon="calendar"
            title="Nothing planned yet"
            description="The next dates go up in January."
          />
        }
      />
    ),
    // A heading over nothing.
    Dont: () => <Events padding="sm" headingLevel={3} title="Coming up" events={[]} />,
  },
};
