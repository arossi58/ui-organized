import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, EmptyState } from "@ui-organized/react";
import { Events, type EventItem } from "@ui-organized/react-blocks";
import { drawnPicture } from "../galleryImages";

/** Drawn pictures, so the stories fetch nothing and render the same everywhere. */
const picture = (scene: Parameters<typeof drawnPicture>[0]) => ({
  src: drawnPicture(scene, 1600, 900),
  alt: "",
  width: 1600,
  height: 900,
});

const EVENTS: EventItem[] = [
  {
    title: "Open studio evening",
    href: "#open-studio",
    day: "14",
    month: "Mar",
    date: "14 March 2026, 18:00",
    dateTime: "2026-03-14T18:00",
    location: "Lisbon studio",
    description: "Demos of what we shipped this quarter, then questions over drinks.",
    image: picture("dusk"),
    tags: ["Meetup"],
    action: { label: "Register", href: "#register-open-studio" },
  },
  {
    title: "Theming from tokens",
    href: "#theming",
    day: "2",
    month: "Apr",
    date: "2 April 2026, 16:00",
    dateTime: "2026-04-02T16:00",
    location: "Online",
    description: "A hands-on hour: one set of tokens, four frameworks, light and dark.",
    image: picture("coast"),
    tags: ["Workshop", "Free"],
    action: { label: "Register", href: "#register-theming" },
  },
  {
    title: "Accessible tables in practice",
    href: "#tables",
    day: "21",
    month: "May",
    date: "21 May 2026, 10:00",
    dateTime: "2026-05-21T10:00",
    location: "Porto, riverside hall",
    description: "Sorting, filtering and editing that work with a keyboard and a screen reader.",
    image: picture("meadow"),
    tags: ["Talk", "Sold out"],
  },
];

const noEvents = (
  <EmptyState
    size="sm"
    headingLevel={3}
    icon="calendar"
    title="Nothing planned yet"
    description="The next season's dates go up in January."
  />
);

const footer = <Button intent="secondary">See past events</Button>;

const meta: Meta<typeof Events> = {
  title: "Components/Blocks/Events",
  component: Events,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "What is coming up, as a row each beside a date block or a card each.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["list", "cards"] },
    columns: { control: "inline-radio", options: [2, 3] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Events>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "list",
    columns: 3,
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Events",
    title: "Coming up",
    description: "Meet the team, in a room or on a call.",
    events: EVENTS,
    footer,
  },
};

/** A row each: the date block, the details, and the action at the row's end. */
export const Default: Story = {
  render: () => (
    <Events
      data-testid="events"
      eyebrow="Events"
      title="Coming up"
      description="Meet the team, in a room or on a call."
      events={EVENTS}
      footer={footer}
    />
  ),
};

/** A card each, the picture on top with the date block over its corner, on a subtle band. */
export const Cards: Story = {
  render: () => (
    <Events
      data-testid="events-cards"
      variant="cards"
      tone="subtle"
      title="Coming up"
      events={EVENTS}
    />
  ),
};

/** Two cards across under a centred heading, without pictures: the date block stands alone. */
export const CardsWithoutImages: Story = {
  render: () => (
    <Events
      data-testid="events-plain"
      variant="cards"
      columns={2}
      align="center"
      title="Coming up"
      events={EVENTS.slice(0, 2).map(({ image: _image, ...event }) => event)}
    />
  ),
};

/** What an empty calendar shows: the `noEvents` slot, here an EmptyState. */
export const NoEvents: Story = {
  render: () => (
    <Events data-testid="events-empty" title="Coming up" events={[]} noEvents={noEvents} />
  ),
};

/** An inverse band: the cards, date blocks, tags and buttons follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Events
      data-testid="events-inverse"
      tone="inverse"
      variant="cards"
      title="Coming up"
      events={EVENTS}
    />
  ),
};
