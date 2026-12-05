import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import {
  Breadcrumb,
  Button,
  Card,
  CardBody,
  PageHeader,
  SectionFooter,
  SectionHeader,
  Tabs,
} from "@ui-organized/react";

const CRUMBS = [{ label: "Settings", href: "#" }, { label: "Billing" }];

const meta: Meta<typeof PageHeader> = {
  title: "Components/Layout/PageHeader",
  component: PageHeader,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The top of a page: a breadcrumb trail, the title and description, the page's actions, and an optional row of tabs. SectionHeader and SectionFooter are the same pattern one level down.",
      },
    },
  },
  argTypes: {
    size: { control: "inline-radio", options: ["md", "lg"] },
    headingLevel: { control: "select", options: [1, 2, 3, 4, 5, 6] },
    divided: { control: "boolean" },
  },
};

export default meta;
type Story = StoryObj<typeof PageHeader>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    title: "Billing",
    description: "Plans, invoices and payment methods for this workspace.",
    size: "md",
    divided: true,
  },
  render: (args) => (
    <PageHeader
      {...args}
      breadcrumbs={<Breadcrumb items={CRUMBS} />}
      actions={
        <>
          <Button intent="secondary">Download invoices</Button>
          <Button>Upgrade plan</Button>
        </>
      }
    />
  ),
};

/** Everything at once: breadcrumbs, description, actions and a rule. */
export const Default: Story = {
  render: () => (
    <PageHeader
      title="Billing"
      description="Plans, invoices and payment methods for this workspace."
      breadcrumbs={<Breadcrumb items={CRUMBS} />}
      actions={
        <>
          <Button intent="secondary">Download invoices</Button>
          <Button>Upgrade plan</Button>
        </>
      }
      divided
    />
  ),
};

/** The Tabs' panels hold the page body, so the tab list is the header's lower edge. */
export const WithTabs: Story = {
  render: () => (
    <PageHeader
      title="Project settings"
      description="Everything about this project, one tab at a time."
      actions={<Button intent="secondary">Share</Button>}
      tabs={
        <Tabs
          tabs={[
            {
              value: "general",
              label: "General",
              content: <p className="text-default-body-medium">General settings.</p>,
            },
            {
              value: "members",
              label: "Members",
              count: 12,
              content: <p className="text-default-body-medium">Members.</p>,
            },
            {
              value: "billing",
              label: "Billing",
              content: <p className="text-default-body-medium">Billing.</p>,
            },
          ]}
        />
      }
    />
  ),
};

/** `md` for an app page, `lg` for a docs or landing page. */
export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
      <PageHeader title="Billing" description="Plans, invoices and payment methods." size="md" />
      <PageHeader title="Billing" description="Plans, invoices and payment methods." size="lg" />
    </div>
  ),
};

/** Actions wrap below the title when the page is narrow; no media query is involved. */
export const Narrow: Story = {
  render: () => (
    <div style={{ width: 360 }}>
      <PageHeader
        title="Billing"
        description="Plans, invoices and payment methods for this workspace."
        actions={
          <>
            <Button intent="secondary">Download</Button>
            <Button>Upgrade</Button>
          </>
        }
      />
    </div>
  ),
};

/** A section inside a page, with its own actions, and the footer that closes it. */
export const Sections: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 32, maxWidth: 720 }}>
      <SectionHeader
        title="Recent orders"
        description="The last 30 days, newest first."
        actions={
          <Button intent="ghost" size="sm">
            View all
          </Button>
        }
        divided
      />
      <Card>
        <CardBody>
          <SectionHeader
            title="Payment method"
            size="sm"
            actions={
              <Button intent="secondary" size="sm">
                Change
              </Button>
            }
          />
          <SectionFooter
            actions={
              <Button intent="ghost" size="sm">
                Remove
              </Button>
            }
            divided
          >
            Visa ending in 4242, expires 08/28
          </SectionFooter>
        </CardBody>
      </Card>
      <SectionHeader
        title="One plan for every team"
        description="Start free, then pay for what you use."
        align="center"
        actions={<Button>Start free</Button>}
      />
    </div>
  ),
};

/**
 * The marketing size: an eyebrow naming the topic, a display title and a wider
 * description. Marketing blocks scale its title down in narrow containers.
 */
export const Marketing: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 48, maxWidth: 960 }}>
      <SectionHeader
        eyebrow="Features"
        title="Everything a small team needs"
        description="Plan the week, share the work and see what shipped, all in one place."
        size="lg"
      />
      <SectionHeader
        eyebrow="Pricing"
        title="Plans that grow with you"
        description="Start free, then pay for the seats you use."
        size="lg"
        align="center"
        actions={<Button>Start free</Button>}
      />
      <SectionHeader eyebrow="Orders" title="Recent orders" description="The last 30 days." />
    </div>
  ),
};

/**
 * SectionHeader's type hooks, set on a wrapper as a site would set them on
 * `:root`: every header inside takes the same title, eyebrow and description
 * type at every size. The last header is outside the wrapper and keeps its
 * size's own type. See `SECTION_HEADER_HOOKS` in `@ui-organized/core`.
 */
export const TypeHooks: Story = {
  name: "Section header type hooks",
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 48, maxWidth: 960 }}>
      <div
        data-testid="hooked"
        style={
          {
            display: "flex",
            flexDirection: "column",
            gap: 48,
            "--section-header-eyebrow-font-size": "12px",
            "--section-header-eyebrow-color": "var(--color-content-secondary)",
            "--section-header-title-font-family": "Georgia, serif",
            "--section-header-title-font-size": "40px",
            "--section-header-title-font-weight": "400",
            "--section-header-title-line-height": "1.1",
            "--section-header-title-color": "var(--color-interactive-primary-default)",
            "--section-header-description-font-size": "18px",
            "--section-header-description-line-height": "28px",
          } as CSSProperties
        }
      >
        {(["sm", "md", "lg"] as const).map((size) => (
          <SectionHeader
            key={size}
            data-testid={`hooked-${size}`}
            size={size}
            eyebrow="Features"
            title={`A ${size} header in the page's type`}
            description="Set once on the page, the same at every size."
          />
        ))}
      </div>
      <SectionHeader
        data-testid="plain-lg"
        size="lg"
        eyebrow="Features"
        title="An lg header in its own type"
        description="No hook reaches it, so it keeps its size's text classes."
      />
    </div>
  ),
};
