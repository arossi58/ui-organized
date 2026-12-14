import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { Locations, type Location } from "@ui-organized/react-blocks";

/** Made-up places, so the stories point at no real address. */
const locations: Location[] = [
  {
    id: "harbour",
    name: "Harbour studio",
    address: ["12 Quay Street", "Floor 3", "Northport NP1 4AB"],
    details: [
      { label: "Hours", value: "Mon to Fri, 9:00 to 18:00" },
      { label: "Phone", value: "+1 555 010 0142", href: "tel:+15550100142" },
    ],
    action: { label: "Get directions", href: "#directions-harbour" },
  },
  {
    id: "old-town",
    name: "Old Town office",
    address: ["48 Lantern Lane", "Eastbridge EB2 9QT"],
    details: [
      { label: "Hours", value: "Mon to Thu, 10:00 to 16:00" },
      { label: "Email", value: "oldtown@example.com", href: "mailto:oldtown@example.com" },
    ],
    action: { label: "Get directions", href: "#directions-old-town" },
  },
  {
    id: "hillside",
    name: "Hillside workshop",
    address: ["7 Orchard Rise", "Westfield WF5 2LD"],
    details: [{ label: "Hours", value: "By appointment" }],
    action: { label: "Get directions", href: "#directions-hillside" },
  },
];

const PINS: Record<string, [number, number]> = {
  harbour: [560, 250],
  "old-town": [300, 370],
  hillside: [170, 210],
};

/**
 * A drawn stand-in for the caller's map, so no story loads a tile or an
 * embed. It takes the block's tokens, so it follows the theme and an inverse
 * band, and it marks the selected place's pin.
 */
function DemoMap({ selected = null }: { selected?: string | null }) {
  return (
    <svg
      viewBox="0 0 800 600"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="A map of the three places"
    >
      <rect width="800" height="600" fill="var(--color-surface-secondary)" />
      <path
        d="M620 0 C 600 120 700 200 640 320 S 720 520 800 560 V0 Z"
        fill="var(--color-border-secondary)"
      />
      <g fill="none" stroke="var(--color-border-primary)" strokeWidth="14" strokeLinecap="round">
        <path d="M0 220 C 200 180 340 260 620 200" />
        <path d="M120 0 C 160 200 260 380 220 600" />
        <path d="M0 460 C 220 420 420 520 700 440" />
        <path d="M420 0 C 380 180 480 380 440 600" />
      </g>
      {Object.entries(PINS).map(([id, [x, y]]) => (
        <circle
          key={id}
          cx={x}
          cy={y}
          r={id === selected ? 20 : 12}
          fill={
            id === selected
              ? "var(--color-interactive-primary-default)"
              : "var(--color-content-secondary)"
          }
          stroke="var(--color-surface-primary)"
          strokeWidth="4"
        />
      ))}
    </svg>
  );
}

const meta: Meta<typeof Locations> = {
  title: "Components/Blocks/Locations",
  component: Locations,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "The places a business can be found, listed beside or under your own map.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["split", "stacked"] },
    mapPosition: { control: "inline-radio", options: ["start", "end"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    selectable: { control: "boolean" },
    map: { control: false },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Locations>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    layout: "split",
    mapPosition: "end",
    align: "start",
    selectable: false,
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Visit",
    title: "Where to find us",
    description: "Three places, each open to visitors.",
    locations,
    map: <DemoMap />,
  },
};

/** Three places in a list, with the map beside them at the end. */
export const Default: Story = {
  render: () => (
    <Locations
      data-testid="locations-split"
      eyebrow="Visit"
      title="Where to find us"
      description="Three places, each open to visitors."
      locations={locations}
      map={<DemoMap />}
    />
  ),
};

/**
 * Each name is a button that picks the place the map shows. The block marks
 * the place; the story's own state moves the pin.
 */
export const Selectable: Story = {
  render: function SelectableLocations() {
    const [selected, setSelected] = useState<string | null>("old-town");
    return (
      <Locations
        data-testid="locations-selectable"
        mapPosition="start"
        tone="subtle"
        title="Pick a place"
        mapLabel="Map of the three places"
        selectable
        selected={selected}
        onLocationActivate={setSelected}
        locations={locations}
        map={<DemoMap selected={selected} />}
      />
    );
  },
};

/** The map above a grid of places, under a centred heading. */
export const Stacked: Story = {
  render: () => (
    <Locations
      data-testid="locations-stacked"
      layout="stacked"
      align="center"
      title="Come and see us"
      description="Walk in during opening hours, or book a time."
      actions={
        <Button intent="secondary" href="#book">
          Book a visit
        </Button>
      }
      locations={locations}
      map={<DemoMap />}
    />
  ),
};

/** No map: the places are a grid across the full width, here on an inverse band. */
export const NoMap: Story = {
  render: () => (
    <Locations
      data-testid="locations-no-map"
      tone="inverse"
      title="Our offices"
      locations={[
        ...locations,
        {
          name: "Riverside desk",
          address: ["3 Mill Walk", "Southbank SB8 1RR"],
          details: [{ label: "Hours", value: "Fri, 9:00 to 13:00" }],
        },
      ]}
    />
  ),
};
