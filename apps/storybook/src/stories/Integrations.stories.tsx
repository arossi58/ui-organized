import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, EmptyState } from "@ui-organized/react";
import {
  Integrations,
  type IntegrationItem,
  type IntegrationsFilter,
} from "@ui-organized/react-blocks";

/**
 * Drawn marks with made-up names, so the stories show no real company's logo
 * and render the same everywhere. Each takes the text colour through
 * `currentColor`.
 */
const SHAPES = {
  circle: <circle cx="24" cy="24" r="18" />,
  square: <rect x="6" y="6" width="36" height="36" rx="8" />,
  triangle: <path d="M24 5 44 41H4z" />,
  diamond: <path d="m24 4 20 20-20 20L4 24z" />,
  ring: <path d="M24 6a18 18 0 1 1 0 36 18 18 0 0 1 0-36zm0 9a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />,
  bars: <path d="M6 14h9v28H6zM19.5 6h9v36h-9zM33 20h9v22h-9z" />,
} as const;

const mark = (shape: keyof typeof SHAPES) => (
  <svg viewBox="0 0 48 48" width={48} height={48} fill="currentColor" aria-hidden="true">
    {SHAPES[shape]}
  </svg>
);

// Every icon named below is registered by both Storybook and the docs site.
const FILTER: IntegrationsFilter = {
  allLabel: "All",
  categories: [
    { id: "messages", label: "Messages" },
    { id: "files", label: "Files" },
    { id: "data", label: "Data" },
  ],
};

const ITEMS: IntegrationItem[] = [
  {
    name: "Email",
    description: "Send a summary to anyone, on the schedule you choose.",
    categories: ["messages"],
    icon: "mail",
    action: { label: "Set up email", href: "#email" },
  },
  {
    name: "Calendar",
    description: "Due dates show up beside your meetings.",
    categories: ["messages"],
    icon: "calendar",
    action: { label: "Connect a calendar", href: "#calendar" },
  },
  {
    name: "Notes",
    description: "Leave a note on anything, and mention a teammate.",
    categories: ["messages"],
    icon: "pencil",
  },
  {
    name: "Documents",
    description: "Keep every export in a folder of your own.",
    categories: ["files"],
    icon: "file",
    action: { label: "Choose a folder", href: "#documents" },
  },
  {
    name: "Uploads",
    description: "Drop files in from anywhere, up to 2 GB each.",
    categories: ["files"],
    icon: "upload",
  },
  {
    name: "Exports",
    description: "A CSV every morning, in the columns you pick.",
    categories: ["files", "data"],
    icon: "download",
    action: { label: "Plan an export", href: "#exports" },
  },
  {
    name: "Webhooks",
    description: "Tell your own service the moment something changes.",
    categories: ["data"],
    icon: "refresh-cw",
    action: { label: "Read the webhook guide", href: "#webhooks" },
  },
  {
    name: "Directory",
    description: "Add and remove people as your team changes.",
    categories: ["data"],
    icon: "users",
  },
];

const LOGOS: IntegrationItem[] = [
  { name: "Ottermill", logo: mark("circle"), action: { label: "Ottermill", href: "#ottermill" } },
  {
    name: "Quillworks",
    logo: mark("square"),
    action: { label: "Quillworks", href: "#quillworks" },
  },
  {
    name: "Brightfern",
    logo: mark("triangle"),
    action: { label: "Brightfern", href: "#brightfern" },
  },
  { name: "Tidewell", logo: mark("diamond"), action: { label: "Tidewell", href: "#tidewell" } },
  { name: "Larkspur", logo: mark("ring"), action: { label: "Larkspur", href: "#larkspur" } },
  { name: "Copperleaf", logo: mark("bars"), action: { label: "Copperleaf", href: "#copperleaf" } },
];

const noResults = (
  <EmptyState
    size="sm"
    headingLevel={3}
    icon="search"
    title="No integrations match"
    description="Try another word, or ask us for the one you need."
    actions={<Button intent="secondary">Request an integration</Button>}
  />
);

const meta: Meta<typeof Integrations> = {
  title: "Components/Blocks/Integrations",
  component: Integrations,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "The products something connects to, with a filter and a search to narrow them.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["grid", "cards"] },
    columns: { control: "inline-radio", options: [2, 3, 4] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Integrations>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "grid",
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Integrations",
    title: "Works with the tools you have",
    description: "Connect them in a minute, and disconnect them as easily.",
    items: ITEMS,
    filter: FILTER,
    search: { placeholder: "Search integrations" },
    noResults,
  },
};

/** Tiles of icon and name under a category filter and a search box. */
export const Default: Story = {
  render: () => (
    <Integrations
      data-testid="integrations"
      eyebrow="Integrations"
      title="Works with the tools you have"
      description="Connect them in a minute, and disconnect them as easily."
      items={ITEMS}
      filter={FILTER}
      search={{ placeholder: "Search integrations" }}
      noResults={noResults}
    />
  ),
};

/** A card each, with what it does and a link to set it up, on a subtle band. */
export const Cards: Story = {
  render: () => (
    <Integrations
      data-testid="integrations-cards"
      variant="cards"
      tone="subtle"
      title="Connect your stack"
      items={ITEMS.slice(0, 6)}
      filter={FILTER}
      noResults={noResults}
    />
  ),
};

/** Logos in tiles under a centred heading, with no controls: a short list needs none. */
export const Logos: Story = {
  render: () => (
    <Integrations
      data-testid="integrations-logos"
      align="center"
      columns={3}
      title="Plays well with others"
      items={LOGOS}
    />
  ),
};

/** What a search that finds nothing shows: the `noResults` slot, here an EmptyState. */
export const NoResults: Story = {
  render: () => (
    <Integrations
      data-testid="integrations-empty"
      title="Works with the tools you have"
      items={ITEMS}
      search={{ placeholder: "Search integrations" }}
      defaultQuery="spreadsheet"
      noResults={noResults}
    />
  ),
};

/** An inverse band: the cards, icons, links and controls follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Integrations
      data-testid="integrations-inverse"
      tone="inverse"
      variant="cards"
      columns={4}
      align="center"
      title="Connect your stack"
      items={ITEMS.slice(0, 4)}
      filter={FILTER}
      search={{ placeholder: "Search integrations" }}
      noResults={noResults}
    />
  ),
};
