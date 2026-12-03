import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Icon } from "@ui-organized/react";
import { HeaderNav, Section, type HeaderNavItem } from "@ui-organized/react-blocks";

const brand = (
  <a
    href="#home"
    style={{
      display: "flex",
      alignItems: "center",
      gap: "var(--spacing-space-02)",
      color: "inherit",
      textDecoration: "none",
    }}
  >
    <Icon name="star" size={24} />
    <span className="text-strong-heading-small">Northstar</span>
  </a>
);

const ITEMS: HeaderNavItem[] = [
  {
    label: "Product",
    columns: 2,
    links: [
      {
        label: "Reports",
        href: "#reports",
        icon: "file-text",
        description: "Charts of every metric you track.",
      },
      {
        label: "Alerts",
        href: "#alerts",
        icon: "mail",
        description: "Hear about changes as they happen.",
      },
      { label: "Access", href: "#access", icon: "lock", description: "Decide who sees what." },
      {
        label: "Exports",
        href: "#exports",
        icon: "download",
        description: "Take your data anywhere.",
      },
    ],
  },
  {
    label: "Resources",
    links: [
      {
        label: "Guides",
        href: "#guides",
        icon: "life-buoy",
        description: "Step by step, from setup to launch.",
      },
      {
        label: "Events",
        href: "#events",
        icon: "calendar",
        description: "Talks and workshops near you.",
      },
    ],
  },
  { label: "Pricing", href: "#pricing", current: true },
  { label: "About", href: "#about" },
];

const actions = (
  <>
    <Button intent="ghost" href="#sign-in">
      Sign in
    </Button>
    <Button href="#start">Get started</Button>
  </>
);

/** The section after the header, so an open panel shows over the page rather than over nothing. */
function Page({ children, after }: { children: React.ReactNode; after?: React.ReactNode }) {
  return (
    <>
      {children}
      <Section tone="subtle" aria-label="Page">
        <p className="text-default-body-large" style={{ margin: 0, maxInlineSize: "40rem" }}>
          Plans, budgets and reports for small teams. Every panel opens over this section, and the
          menu button's sheet slides in over all of it.
        </p>
      </Section>
      {after}
    </>
  );
}

const meta: Meta<typeof HeaderNav> = {
  title: "Components/Blocks/HeaderNav",
  component: HeaderNav,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The bar across the top of a page: the brand, the site's links and the actions. Where the bar is wide enough the links are a NavigationMenu, each group a panel of links; where it isn't, they fold behind a menu button into a Sheet, each group an accordion section. Both are a nav named \"Main\", and only one is shown at a time.",
      },
    },
  },
  argTypes: {
    collapseBelow: { control: "inline-radio", options: ["md", "lg"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof HeaderNav>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    collapseBelow: "md",
    sticky: false,
    tone: "default",
    width: "lg",
    brand,
    items: ITEMS,
    actions,
  },
  render: (args) => (
    <Page>
      <HeaderNav {...args} />
    </Page>
  ),
};

/** The brand, two groups and two links, and the actions at the end. */
export const Default: Story = {
  render: () => (
    <Page>
      <HeaderNav data-testid="header-nav-default" brand={brand} items={ITEMS} actions={actions} />
    </Page>
  ),
};

/** In a narrow column the links fold behind the menu button, and the actions stay. */
export const Narrow: Story = {
  render: () => (
    <div style={{ maxInlineSize: 390 }}>
      <Page>
        <HeaderNav
          data-testid="header-nav-narrow"
          brand={brand}
          items={ITEMS}
          actions={
            <Button size="sm" href="#start">
              Get started
            </Button>
          }
        />
      </Page>
    </div>
  ),
};

/** Stays at the top of the page as it scrolls, and folds below `lg` rather than `md`. */
export const Sticky: Story = {
  render: () => (
    // Room to scroll, so the bar has somewhere to stick.
    <Page after={<div style={{ blockSize: "100vh" }} />}>
      <HeaderNav
        data-testid="header-nav-sticky"
        sticky
        collapseBelow="lg"
        brand={brand}
        items={ITEMS}
        actions={actions}
      />
    </Page>
  ),
};

/** An inverse bar: the links, the panels' triggers and the actions follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Page>
      <HeaderNav
        data-testid="header-nav-inverse"
        tone="inverse"
        brand={brand}
        items={ITEMS}
        actions={actions}
      />
    </Page>
  ),
};
