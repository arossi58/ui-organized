import type { Meta, StoryObj } from "@storybook/react-vite";
import { Awards, type AwardItem } from "@ui-organized/react-blocks";

/**
 * Drawn badges for made-up prizes, so the stories show no real award's mark
 * and render the same everywhere. Each takes the block's muted colour through
 * `currentColor`.
 */
const STAR =
  "M32 17 35.2 25.6 44.4 26 37.2 31.7 39.6 40.5 32 35.5 24.4 40.5 26.8 31.7 19.6 26 28.8 25.6z";

/** A laurel's left branch, leaf by leaf: centre and turn. The right mirrors it. */
const LAUREL = [
  [23.5, 51.1, -45],
  [15.6, 44.5, -15],
  [12.1, 34.7, 15],
  [13.9, 24.5, 45],
  [20.5, 16.6, 75],
] as const;

const BADGES = {
  medal: (
    <>
      <path d="m22 40-6 20 9-4 5 7 2-19zm20 0 6 20-9-4-5 7-2-19z" />
      <path
        fillRule="evenodd"
        d="M32 6a20 20 0 1 1 0 40 20 20 0 0 1 0-40zm0 5a15 15 0 1 0 0 30 15 15 0 0 0 0-30z"
      />
      <path d={STAR} transform="translate(0 -4)" />
    </>
  ),
  shield: (
    <path fillRule="evenodd" d={`M32 4 56 12v18c0 15-10 26-24 30C18 56 8 45 8 30V12z${STAR}`} />
  ),
  trophy: (
    <path d="M18 6h28v6h10v6c0 9-6 15-13 16-2 6-6 9-8 10v10h9v6H20v-6h9V44c-2-1-6-4-8-10-7-1-13-7-13-16v-6h10zm-4 12c0 5 3 8 6 9-1-3-2-6-2-9zm32 0c0 3-1 6-2 9 3-1 6-4 6-9z" />
  ),
  ribbon: (
    <>
      <path d="m20 38-4 22 16-8 16 8-4-22z" />
      <circle cx="32" cy="26" r="20" />
    </>
  ),
  laurel: (
    <>
      {LAUREL.map(([x, y, turn]) => (
        <g key={`${x}-${y}`}>
          <ellipse cx={x} cy={y} rx="3" ry="6" transform={`rotate(${turn} ${x} ${y})`} />
          <ellipse cx={64 - x} cy={y} rx="3" ry="6" transform={`rotate(${-turn} ${64 - x} ${y})`} />
        </g>
      ))}
      <path d={STAR} transform="translate(0 2)" />
    </>
  ),
} as const;

function badge(shape: keyof typeof BADGES) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={64}
      height={64}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {BADGES[shape]}
    </svg>
  );
}

const items: AwardItem[] = [
  {
    title: "Best developer tool",
    issuer: "Product Awards",
    year: "2025",
    logo: badge("trophy"),
  },
  { title: "Design of the year", issuer: "Interface Prize", year: "2025", logo: badge("medal") },
  { title: "Top 10 to watch", issuer: "Builder Weekly", year: "2024", logo: badge("laurel") },
  { title: "Most accessible", issuer: "Open Web Fund", year: "2024", logo: badge("shield") },
  { title: "Community favourite", issuer: "Makers Vote", year: "2023", logo: badge("ribbon") },
];

const linked: AwardItem[] = items.map((item, index) => ({
  ...item,
  href: `#award-${index + 1}`,
}));

const meta: Meta<typeof Awards> = {
  title: "Components/Blocks/Awards",
  component: Awards,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "The prizes and recognition a product has won, as badges or a row each.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["grid", "list"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    columns: { control: "inline-radio", options: [2, 3, 4, 5, 6] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Awards>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "grid",
    align: "center",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Recognition",
    title: "Award-winning, five times over",
    // Linked, so the keyboard contract has a link to reach and a ring to see.
    items: linked,
  },
};

/** Five badges in a row, each with its title, issuer and year under it. */
export const Default: Story = {
  render: () => (
    <Awards
      data-testid="awards-grid"
      eyebrow="Recognition"
      title="Award-winning, five times over"
      items={items}
    />
  ),
};

/** A row an award, each a link to the story behind it, with the year at the end. */
export const List: Story = {
  render: () => (
    <Awards
      data-testid="awards-list"
      variant="list"
      align="start"
      width="md"
      tone="subtle"
      title="Awards"
      description="What others have said about the work."
      items={linked}
    />
  ),
};

/** Linked badges, three across and started at the edge, on an inverse band. */
export const Linked: Story = {
  render: () => (
    <Awards
      data-testid="awards-linked"
      tone="inverse"
      align="start"
      columns={3}
      title="Read about each award"
      items={linked}
    />
  ),
};
