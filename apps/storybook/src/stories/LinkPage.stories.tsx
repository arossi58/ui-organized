import type { Meta, StoryObj } from "@storybook/react-vite";
import { LinkPage, type LinkPageItem, type LinkPageSocial } from "@ui-organized/react-blocks";
import { BRAND_NAME } from "../brand";

const links: LinkPageItem[] = [
  { label: "Read the docs", href: "#docs", featured: true },
  {
    label: "Theme Builder",
    href: "#builder",
    description: "Pick a colour and a type scale, then export",
    icon: "settings",
  },
  { label: "Browse the components", href: "#components", icon: "grid-2x2" },
  { label: "What's new", href: "#changelog", icon: "star" },
];

const socials: LinkPageSocial[] = [
  { label: "Email", href: "#email", icon: "mail" },
  { label: "Community", href: "#community", icon: "users" },
  { label: "Source", href: "#source", icon: "external-link" },
];

const meta: Meta<typeof LinkPage> = {
  title: "Components/Blocks/LinkPage",
  component: LinkPage,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: 'A "link in bio" page: an avatar, a name, a stack of links and social icons.',
      },
    },
  },
  argTypes: {
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    headingLevel: { control: "inline-radio", options: [1, 2, 3] },
  },
};

export default meta;
type Story = StoryObj<typeof LinkPage>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    tone: "default",
    fill: true,
    name: BRAND_NAME,
    description: "A design system for four frameworks.",
    links,
    socials,
    footer: "Made with UI Organized",
  },
};

/** The whole page: centred in the window, the featured link as the primary button. */
export const Default: Story = {
  render: () => (
    <LinkPage
      data-testid="link-page-default"
      render={<main />}
      name={BRAND_NAME}
      description="A design system for four frameworks."
      links={links}
      socials={socials}
      footer="Made with UI Organized"
    />
  ),
};

/** As tall as its content, on a subtle surface, with the links alone. */
export const LinksOnly: Story = {
  render: () => (
    <LinkPage
      data-testid="link-page-links"
      tone="subtle"
      fill={false}
      headingLevel={2}
      name="Robin Okafor"
      links={links.map(({ icon: _icon, description: _description, ...link }) => link)}
    />
  ),
};

/** The page's other mode, with a text link among the socials. */
export const Inverse: Story = {
  render: () => (
    <LinkPage
      data-testid="link-page-inverse"
      tone="inverse"
      fill={false}
      headingLevel={2}
      name={BRAND_NAME}
      description="A design system for four frameworks."
      links={links.slice(0, 3)}
      socials={[...socials.slice(0, 2), { label: "Newsletter", href: "#newsletter" }]}
    />
  ),
};
