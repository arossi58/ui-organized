import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { Button, Card, CardBody, Input, SectionHeader, Tag } from "@ui-organized/react";
import { Container, Grid, Section } from "@ui-organized/react-blocks";

const FEATURES = [
  {
    title: "One source of truth",
    body: "Every value comes from a token, so one change reaches every page.",
  },
  {
    title: "Four frameworks",
    body: "The same markup and classes in React, Svelte, Vue and Angular.",
  },
  { title: "Themes without forks", body: "Swap the brand and the neutral; the components follow." },
  {
    title: "Accessible by default",
    body: "Keyboard, focus and contrast are part of each component.",
  },
];

function FeatureCards({ count = 3 }: { count?: number }) {
  return FEATURES.slice(0, count).map((f) => (
    <Card key={f.title}>
      <CardBody>
        <h3 className="text-strong-body-large" style={{ margin: 0 }}>
          {f.title}
        </h3>
        <p className="text-default-body-medium" style={{ margin: "8px 0 0" }}>
          {f.body}
        </p>
      </CardBody>
    </Card>
  ));
}

const meta: Meta<typeof Section> = {
  title: "Components/Blocks/Section",
  component: Section,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A full-width band with a surface and a centred column: the layout every marketing block is built on. Container is the column on its own and Grid lays out equal columns inside either. All three respond to their container's width, not the window's, so a section in a narrow frame takes its narrow layout.",
      },
    },
  },
  argTypes: {
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Section>;

export const Inspect: Story = {
  tags: ["dev"],
  args: { tone: "default", padding: "md", width: "lg" },
  render: (args) => (
    <Section {...args} aria-labelledby="inspect-title">
      <SectionHeader
        size="lg"
        eyebrow="Features"
        title={<span id="inspect-title">Everything in one place</span>}
        description="A section holds a heading and whatever comes under it."
      />
      <Grid columns={3} style={{ marginTop: 32 }}>
        <FeatureCards />
      </Grid>
    </Section>
  ),
};

/** A heading and a grid of cards: the shape most sections take. */
export const Default: Story = {
  render: () => (
    <Section aria-labelledby="default-title">
      <SectionHeader
        size="lg"
        eyebrow="Features"
        title={<span id="default-title">Everything in one place</span>}
        description="A section holds a heading and whatever comes under it."
      />
      <Grid columns={3} style={{ marginTop: 32 }}>
        <FeatureCards />
      </Grid>
    </Section>
  ),
};

/** A page background of its own, for `none` to sit on: a dot lattice. */
const PAGE_PATTERN = {
  backgroundColor: "var(--color-surface-secondary)",
  backgroundImage: "radial-gradient(var(--color-border-primary) 1.5px, transparent 1.5px)",
  backgroundSize: "16px 16px",
} as const;

/**
 * `default` and `subtle` are the page's own surfaces. `inverse` is the page's
 * other mode: dark on a light page, light on a dark one, for the section and
 * everything in it. `none` paints no surface, so the page's own background
 * shows through: here, a dot lattice.
 */
export const Tones: Story = {
  render: () => (
    <>
      {(["default", "subtle", "inverse", "none"] as const).map((tone) => {
        const section = (
          <Section
            key={tone}
            tone={tone}
            padding="sm"
            aria-label={`${tone} tone`}
            data-testid={`tone-${tone}`}
          >
            <SectionHeader
              title={`tone="${tone}"`}
              description="The surface, the text and every component inside follow the tone."
              actions={<Button>Get started</Button>}
            />
          </Section>
        );
        return tone === "none" ? (
          <div key={tone} style={PAGE_PATTERN} data-testid="tone-none-page">
            {section}
          </div>
        ) : (
          section
        );
      })}
    </>
  ),
};

/**
 * An inverse band between two default ones. Its controls, tags and links take
 * the other mode with no prop of their own.
 */
export const Inverse: Story = {
  render: () => (
    <>
      <Section padding="sm" aria-label="Before">
        <p className="text-default-body-medium" style={{ margin: 0 }}>
          A section in the page's mode.
        </p>
      </Section>
      <Section tone="inverse" aria-labelledby="inverse-title" data-testid="inverse-section">
        <SectionHeader
          size="lg"
          eyebrow="Newsletter"
          title={<span id="inverse-title">Hear about new releases</span>}
          description="One email when a version ships. Nothing else."
        />
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            marginTop: 24,
            alignItems: "center",
          }}
        >
          <Input
            aria-label="Email address"
            placeholder="you@example.com"
            style={{ maxWidth: 280 }}
          />
          <Button data-testid="inverse-button">Subscribe</Button>
          <Tag>Monthly</Tag>
        </div>
      </Section>
      <Section padding="sm" aria-label="After">
        <p className="text-default-body-medium" style={{ margin: 0 }}>
          And back to the page's mode.
        </p>
      </Section>
    </>
  ),
};

/** The widest the content gets: 40, 60 or 72.5rem, or the full width. */
export const Widths: Story = {
  render: () => (
    <>
      {(["sm", "md", "lg", "full"] as const).map((width) => (
        <Section key={width} width={width} padding="sm" tone="subtle" aria-label={`${width} width`}>
          <div
            style={{
              padding: 16,
              border: "1px dashed var(--color-border-primary)",
              borderRadius: 8,
            }}
          >
            <code>width="{width}"</code>
          </div>
        </Section>
      ))}
    </>
  ),
};

/**
 * One to four columns at the widest. A 3-column grid is two from 30rem and
 * three from 45rem of its container; a 4-column one is two from 30rem and four
 * from 60rem.
 */
export const GridColumns: Story = {
  render: () => (
    <Section aria-label="Grid columns">
      {([1, 2, 3, 4] as const).map((columns) => (
        <div key={columns} style={{ marginBottom: 32 }}>
          <p className="text-strong-body-small" style={{ margin: "0 0 12px" }}>
            columns={columns}
          </p>
          <Grid columns={columns} data-testid={`grid-${columns}`}>
            <FeatureCards count={4} />
          </Grid>
        </div>
      ))}
    </Section>
  ),
};

function Column({ children }: { children: string }) {
  return (
    <div style={{ padding: 16, border: "1px dashed var(--color-border-primary)", borderRadius: 8 }}>
      <code>{children}</code>
    </div>
  );
}

/**
 * Hooks fit the blocks to a page's own layout, at every width. A site would
 * set them on `:root`; here a wrapper sets a 50rem column, a 48px gutter and
 * md padding of 24px at the top and 72px at the bottom, and every section and
 * Container inside follows. The second section sets its own padding, which
 * wins inside it. See `BLOCK_HOOKS` in `@ui-organized/blocks-core`.
 */
export const ThemeHooks: Story = {
  name: "Theme hooks",
  render: () => (
    <div
      style={
        {
          "--block-width-lg": "50rem",
          "--block-gutter": "48px",
          "--block-padding-md": "24px 72px",
        } as CSSProperties
      }
    >
      <Section tone="subtle" aria-label="Hooks from the page" data-testid="hooks-page">
        <Column>--block-width-lg: 50rem; --block-gutter: 48px</Column>
      </Section>
      <Section
        aria-label="A section's own hook"
        data-testid="hooks-own"
        style={{ "--block-padding-md": "32px" } as CSSProperties}
      >
        <Column>--block-padding-md: 32px</Column>
      </Section>
      <Container data-testid="hooks-container" style={{ paddingBlock: 24 }}>
        <Column>A bare Container takes the column and the gutter</Column>
      </Container>
    </div>
  ),
};

/** A Container on its own, outside a section: a centred column with a gutter. */
export const ContainerOnly: Story = {
  name: "Container",
  render: () => (
    <Container width="md" style={{ paddingBlock: 32 }}>
      <SectionHeader
        title="A narrower column"
        description="Container is the column a Section draws, without the band around it."
      />
    </Container>
  ),
};
