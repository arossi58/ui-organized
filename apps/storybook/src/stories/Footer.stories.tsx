import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Icon, Input } from "@ui-organized/react";
import { Footer, type FooterColumn } from "@ui-organized/react-blocks";
import { UIOrganizedBrand } from "../brand";

const brand = <UIOrganizedBrand />;

const COLUMNS: FooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Pricing", href: "#pricing" },
      { label: "Changelog", href: "#changelog" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "#docs" },
      { label: "Guides", href: "#guides" },
      { label: "Status", href: "#status" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#about" },
      { label: "Careers", href: "#careers" },
      { label: "Contact", href: "#contact" },
    ],
  },
];

const LEGAL_LINKS = [
  { label: "Privacy", href: "#privacy" },
  { label: "Terms", href: "#terms" },
];

/** The newsletter recipe: a labelled email Input and a submit Button in a form, the Button wrapping under the Input when the column is narrow. */
const newsletter = (
  <form
    aria-label="Newsletter"
    onSubmit={(event) => event.preventDefault()}
    style={{
      display: "flex",
      flexWrap: "wrap",
      alignItems: "flex-end",
      gap: "var(--spacing-space-03)",
    }}
  >
    <div style={{ flex: "1 1 12rem", minInlineSize: 0 }}>
      <Input label="Get the monthly update" type="email" placeholder="you@example.com" />
    </div>
    <Button type="submit" intent="secondary">
      Subscribe
    </Button>
  </form>
);

const social = (
  <>
    <Button intent="ghost" size="sm" icon="mail" aria-label="Email us" href="#email" />
    <Button intent="ghost" size="sm" icon="phone" aria-label="Call us" href="#call" />
  </>
);

const meta: Meta<typeof Footer> = {
  title: "Components/Blocks/Footer",
  component: Footer,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          'The foot of a page: the brand, the site\'s links and a legal row. `columns` puts links under headings beside the brand once there is room; `simple` puts them in one row, with the legal row ruled off under them; `inline` puts the brand, the links and the legal row all on one row that wraps. The links are a nav named "Footer".',
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["columns", "simple", "inline"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Footer>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "columns",
    tone: "default",
    padding: "md",
    width: "lg",
    brand,
    tagline: "Plans, budgets and reports for small teams.",
    columns: COLUMNS,
    links: COLUMNS[0]!.links,
    legal: "© 2026 UI Organized. All rights reserved.",
    legalLinks: LEGAL_LINKS,
    social,
  },
};

/** Columns of links beside the brand, a newsletter form, and the legal row with contact links. */
export const Default: Story = {
  render: () => (
    <Footer
      data-testid="footer-default"
      tone="subtle"
      brand={brand}
      tagline="Plans, budgets and reports for small teams."
      newsletter={newsletter}
      columns={COLUMNS}
      legal="© 2026 UI Organized. All rights reserved."
      legalLinks={LEGAL_LINKS}
      social={social}
    />
  ),
};

/** One row of links beside the brand, and a copyright line under them. */
export const Simple: Story = {
  render: () => (
    <Footer
      data-testid="footer-simple"
      padding="sm"
      brand={brand}
      links={[
        { label: "Features", href: "#features" },
        { label: "Pricing", href: "#pricing", current: true },
        { label: "Documentation", href: "#docs" },
        { label: "Contact", href: "#contact" },
      ]}
      legal="© 2026 UI Organized"
      legalLinks={LEGAL_LINKS}
    />
  ),
};

/** Everything on one row, spread across it, for a site with a few links: it wraps when narrow. */
export const Inline: Story = {
  render: () => (
    <Footer
      data-testid="footer-inline"
      variant="inline"
      padding="sm"
      brand={brand}
      links={[
        { label: "Documentation", href: "#docs" },
        { label: "Changelog", href: "#changelog" },
        { label: "Contact", href: "#contact" },
      ]}
      legal="© 2026 UI Organized"
      legalLinks={LEGAL_LINKS}
    />
  ),
};

/** An inverse band: the rule, the links and the form follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Footer
      data-testid="footer-inverse"
      tone="inverse"
      brand={brand}
      tagline="Plans, budgets and reports for small teams."
      newsletter={newsletter}
      columns={COLUMNS}
      legal="© 2026 UI Organized. All rights reserved."
      legalLinks={LEGAL_LINKS}
      social={social}
    />
  ),
};
