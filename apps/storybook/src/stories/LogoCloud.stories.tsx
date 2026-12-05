import type { Meta, StoryObj } from "@storybook/react-vite";
import { LogoCloud, type LogoCloudItem } from "@ui-organized/react-blocks";

/**
 * Drawn marks with made-up names, so the stories show no real company's logo
 * and render the same everywhere. Each takes the block's muted text colour
 * through `currentColor`.
 */
const SHAPES = {
  circle: <circle cx="12" cy="16" r="10" />,
  square: <rect x="2" y="6" width="20" height="20" rx="4" />,
  triangle: <path d="M12 4 23 27H1z" />,
  diamond: <path d="m12 4 11 12-11 12L1 16z" />,
  ring: <path d="M12 6a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z" />,
  bars: <path d="M2 8h5v18H2zM9.5 4h5v22h-5zM17 12h5v14h-5z" />,
} as const;

function mark(name: string, shape: keyof typeof SHAPES, width: number) {
  return (
    <svg
      viewBox={`0 0 ${width} 32`}
      width={width}
      height={32}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {SHAPES[shape]}
      <text
        x="30"
        y="22"
        fontSize="17"
        fontWeight="600"
        style={{ fontFamily: "var(--type-font-body)" }}
      >
        {name}
      </text>
    </svg>
  );
}

const logos: LogoCloudItem[] = [
  { name: "Ottermill", logo: mark("Ottermill", "circle", 116) },
  { name: "Quillworks", logo: mark("Quillworks", "square", 124) },
  { name: "Brightfern", logo: mark("Brightfern", "triangle", 122) },
  { name: "Tidewell", logo: mark("Tidewell", "diamond", 104) },
  { name: "Larkspur", logo: mark("Larkspur", "ring", 108) },
  { name: "Copperleaf", logo: mark("Copperleaf", "bars", 128) },
];

const more: LogoCloudItem[] = [
  ...logos,
  { name: "Hollowby", logo: mark("Hollowby", "square", 110) },
  { name: "Wrenfield", logo: mark("Wrenfield", "circle", 116) },
];

const meta: Meta<typeof LogoCloud> = {
  title: "Components/Blocks/LogoCloud",
  component: LogoCloud,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The names a product is known by: a row of logos under, or beside, a line that says who they are. `grid` sets them in equal cells that wrap; `marquee` scrolls them in one row and pauses on hover or focus. Each logo is a picture named by its `name`, and in a grid a logo with an `href` is a link.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["grid", "marquee"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    columns: { control: "inline-radio", options: [2, 3, 4, 5, 6] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof LogoCloud>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "grid",
    align: "center",
    tone: "default",
    padding: "md",
    width: "lg",
    title: "Trusted by 4,000 teams",
    logos,
  },
};

/** A centred line over a row of six logos, which wraps into rows of three and two. */
export const Default: Story = {
  render: () => <LogoCloud data-testid="logos-grid" title="Trusted by 4,000 teams" logos={logos} />,
};

/** The logos scrolling beside a line at the start, on a subtle band. */
export const Marquee: Story = {
  render: () => (
    <LogoCloud
      data-testid="logos-marquee"
      variant="marquee"
      align="start"
      tone="subtle"
      padding="sm"
      title="As seen in"
      logos={logos}
    />
  ),
};

/** Eight logos in two rows of four, each a link to its customer story, on an inverse band. */
export const Linked: Story = {
  render: () => (
    <LogoCloud
      data-testid="logos-linked"
      tone="inverse"
      title="Read how they work"
      logos={more.map((logo) => ({ ...logo, href: `#${logo.name.toLowerCase()}` }))}
    />
  ),
};
