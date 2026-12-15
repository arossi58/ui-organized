import { Portfolio, type PortfolioFilter, type PortfolioItem } from "@ui-organized/react-blocks";
import { drawnPicture } from "../../../../../storybook/src/galleryImages";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// Drawn pictures, so the examples fetch nothing.

const FILTER: PortfolioFilter = {
  allLabel: "All",
  categories: [
    { id: "identity", label: "Identity" },
    { id: "web", label: "Web" },
    { id: "print", label: "Print" },
  ],
};

const wide: PortfolioItem = {
  title: "Ottermill",
  href: "#",
  description: "A new identity for a river-freight company.",
  image: {
    src: drawnPicture("coast", 1600, 900),
    alt: "Teal hills by the sea",
    width: 1600,
    height: 900,
  },
  categories: ["identity"],
};

/** A tall picture, with its sun near the top and its hills at the foot. */
const tall: PortfolioItem = {
  title: "Brightfern",
  href: "#",
  description: "A shop that sells houseplants by the light they need.",
  image: {
    src: drawnPicture("meadow", 1200, 1600),
    alt: "Green hills under a soft sun",
    width: 1200,
    height: 1600,
  },
  categories: ["web"],
};

export const portfolioExamples: UsageExampleSet = {
  filter: {
    layout: "fullscreen",
    Do: () => <Portfolio padding="sm" headingLevel={3} title="Recent work" items={[wide]} />,
    // Four tabs to narrow a list of one.
    Dont: () => (
      <Portfolio
        padding="sm"
        headingLevel={3}
        title="Recent work"
        items={[wide]}
        filter={FILTER}
        noResults="Nothing here yet."
      />
    ),
  },

  crop: {
    layout: "fullscreen",
    Do: () => (
      <Portfolio
        padding="sm"
        headingLevel={3}
        title="Recent work"
        variant="masonry"
        items={[tall]}
      />
    ),
    // Cropped wide, the sun and the foot of the picture are cut away.
    Dont: () => <Portfolio padding="sm" headingLevel={3} title="Recent work" items={[tall]} />,
  },
};
