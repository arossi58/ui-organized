import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { Team, type TeamMember } from "@ui-organized/react-blocks";

/**
 * Made-up people, so the stories introduce no real team. The avatars show
 * initials rather than photos, so every render is the same.
 */
const person = (name: string, role: string, bio: string): TeamMember => {
  const slug = name.toLowerCase().replace(/\W+/g, "-");
  return {
    name,
    role,
    bio,
    links: [
      { label: `${name}'s site`, href: `#${slug}`, icon: "external-link" },
      { label: `Email ${name}`, href: `#email-${slug}`, icon: "mail" },
    ],
  };
};

const members: TeamMember[] = [
  person("Vinny Rossi", "Design lead", "Draws the system before anyone builds it."),
  person("Silvio Dante", "Engineer", "Keeps the four libraries in step with each other."),
  person("Tony Soprano", "Founder", "Started it on a weekend to stop rebuilding buttons."),
  person("Carmela Soprano", "Product manager", "Decides what ships next, and what waits."),
  person("Paulie Gualtieri", "Design systems", "Turns a decision in a file into a token in code."),
  person(
    "Christopher Moltisanti",
    "Front-end lead",
    "Reviews every component for keyboard and screen reader.",
  ),
  person("Adriana La Cerva", "Engineer", "Owns the docs site and the build that publishes it."),
  person(
    "Meadow Soprano",
    "Content designer",
    "Writes the words on every page, and the usage guides.",
  ),
];

const more: TeamMember[] = [
  ...members,
  ...[
    ["Patsy Parisi", "Support"],
    ["Irina Peltsin", "Engineer"],
    ["Benny Fazio", "Designer"],
    ["Charmaine Bucco", "Operations"],
    ["Vito Spatafore", "Engineer"],
    ["Jennifer Melfi", "Researcher"],
    ["Ralph Cifaretto", "Designer"],
    ["Gloria Trillo", "Engineer"],
  ].map(([name, role]) => ({ name: name!, role })),
];

const invite = (
  <>
    <p className="text-strong-body-large">We're hiring</p>
    <p className="text-default-body-medium">Four open roles, all remote.</p>
    <Button intent="secondary" size="sm" href="#careers">
      See open roles
    </Button>
  </>
);

const meta: Meta<typeof Team> = {
  title: "Components/Blocks/Team",
  component: Team,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "The people behind a product, as faces, cards, rows or a wall of avatars.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["grid", "cards", "list", "wall"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    columns: { control: "inline-radio", options: [2, 3, 4] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Team>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "grid",
    align: "center",
    tone: "default",
    padding: "md",
    width: "lg",
    title: "The people behind it",
    description: "A small team, building in the open.",
    members,
  },
};

/** Eight faces, four across, with each name and role under them. */
export const Default: Story = {
  render: () => (
    <Team
      data-testid="team-grid"
      title="The people behind it"
      description="A small team, building in the open."
      members={members}
    />
  ),
};

/** Each person in a card with a bio and icon links, and an invite to join as the last card. */
export const Cards: Story = {
  render: () => (
    <Team
      data-testid="team-cards"
      variant="cards"
      align="start"
      tone="subtle"
      title="Meet the team"
      members={members.slice(0, 5)}
      invite={invite}
    />
  ),
};

/** A row a person: who they are, their bio, then their links. */
export const List: Story = {
  render: () => (
    <Team
      data-testid="team-list"
      variant="list"
      align="start"
      width="md"
      title="Leadership"
      members={members.slice(0, 4)}
    />
  ),
};

/** Sixteen avatars packed tight on an inverse band, each named in a tooltip; the first eight link to a profile. */
export const Wall: Story = {
  render: () => (
    <Team
      data-testid="team-wall"
      variant="wall"
      tone="inverse"
      title="Sixteen people, four time zones"
      members={more}
      invite={
        <Button intent="secondary" size="sm" href="#careers">
          Join us
        </Button>
      }
    />
  ),
};
