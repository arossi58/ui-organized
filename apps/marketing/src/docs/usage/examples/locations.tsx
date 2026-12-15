import { Locations, type Location } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// Made-up places, so no example points at a real address.

const even: Location[] = [
  {
    name: "Harbour studio",
    address: ["12 Quay Street", "Northport NP1 4AB"],
    details: [{ label: "Hours", value: "Mon to Fri, 9:00 to 18:00" }],
  },
  {
    name: "Old Town office",
    address: ["48 Lantern Lane", "Eastbridge EB2 9QT"],
    details: [{ label: "Hours", value: "Mon to Thu, 10:00 to 16:00" }],
  },
];

const uneven: Location[] = [
  {
    name: "Harbour studio",
    address: ["12 Quay Street", "Northport NP1 4AB"],
    details: [{ label: "Hours", value: "Mon to Fri, 9:00 to 18:00" }],
  },
  {
    name: "Old Town office",
    details: [{ label: "Phone", value: "+1 555 010 0142" }],
  },
];

const lines: Location[] = [
  {
    name: "Harbour studio",
    address: ["12 Quay Street", "Floor 3", "Northport NP1 4AB"],
  },
];

const oneLine: Location[] = [
  {
    name: "Harbour studio",
    address: ["12 Quay Street, Floor 3, Northport NP1 4AB"],
  },
];

export const locationsExamples: UsageExampleSet = {
  same: {
    layout: "fullscreen",
    Do: () => <Locations padding="sm" headingLevel={3} title="Offices" locations={even} />,
    // Hours for one and a phone number for the other: the two can't be compared.
    Dont: () => <Locations padding="sm" headingLevel={3} title="Offices" locations={uneven} />,
  },

  address: {
    layout: "fullscreen",
    Do: () => <Locations padding="sm" headingLevel={3} title="Office" locations={lines} />,
    // One string for the whole address: it breaks wherever the card ends.
    Dont: () => <Locations padding="sm" headingLevel={3} title="Office" locations={oneLine} />,
  },
};
