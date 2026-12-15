import { useState, type CSSProperties, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { PageLoader } from "@ui-organized/react-blocks";

/** Room round a story's region, as a page has round its content. */
const page: CSSProperties = { padding: "var(--spacing-space-08)" };

/** A region of a page, with an edge, for a loader to fill. */
const region: CSSProperties = {
  border: "1px solid var(--color-border-secondary)",
  borderRadius: "var(--border-radius-05)",
  overflow: "hidden",
};

/** Something that has loaded: a few lines for the loader to lie over, and a link. */
function Posts() {
  return (
    <div
      style={{
        display: "grid",
        justifyItems: "start",
        gap: "var(--spacing-space-03)",
        padding: "var(--spacing-space-06)",
      }}
    >
      {["Dark mode, a year on", "How the tokens are named", "Four libraries, one core"].map(
        (title) => (
          <p key={title} className="text-default-body-medium" style={{ margin: 0 }}>
            {title}
          </p>
        ),
      )}
      <Button intent="link" href="#posts">
        All posts
      </Button>
    </div>
  );
}

/**
 * A stand-in for a window: a transformed box holds a `position: fixed` child
 * inside it, so the `fill` story covers this frame rather than the whole page.
 */
function Window({ children }: { children: ReactNode }) {
  return (
    <div
      data-testid="page-loader-window"
      style={{ ...region, position: "relative", blockSize: 320, transform: "translateZ(0)" }}
    >
      <p
        className="text-default-body-medium"
        style={{ margin: 0, padding: "var(--spacing-space-06)" }}
      >
        The page underneath.
      </p>
      {children}
    </div>
  );
}

const meta: Meta<typeof PageLoader> = {
  title: "Components/Blocks/PageLoader",
  component: PageLoader,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "What a route, or one region of it, shows while it loads: a spinner or a bar.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["spinner", "bar"] },
  },
};

export default meta;
type Story = StoryObj<typeof PageLoader>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "spinner",
    loading: true,
    delay: 0,
    label: "Loading",
    showLabel: true,
    fill: false,
  },
};

/** On its own it fills its region, the spinner in the middle. */
export const Default: Story = {
  render: () => (
    <div style={page}>
      <div style={region}>
        <PageLoader data-testid="page-loader-default" />
      </div>
    </div>
  ),
};

/** The label under the spinner. */
export const WithLabel: Story = {
  render: () => (
    <div style={page}>
      <div style={region}>
        <PageLoader data-testid="page-loader-label" label="Loading posts" showLabel />
      </div>
    </div>
  ),
};

/** A bar along the top edge of its region. */
export const Bar: Story = {
  render: () => (
    <div style={page}>
      <div style={region}>
        <PageLoader data-testid="page-loader-bar" variant="bar" />
      </div>
    </div>
  ),
};

/**
 * Round its children it lies over them while they load, dimmed and inert, and
 * leaves them as they were when the load ends.
 */
export const Wrapping: Story = {
  render: function Render() {
    const [loading, setLoading] = useState(true);
    return (
      <div style={{ ...page, display: "grid", gap: "var(--spacing-space-04)" }}>
        <div>
          <Button intent="secondary" size="sm" onClick={() => setLoading((on) => !on)}>
            {loading ? "Finish loading" : "Load again"}
          </Button>
        </div>
        <div style={region}>
          <PageLoader data-testid="page-loader-wrapping" loading={loading} label="Loading posts">
            <Posts />
          </PageLoader>
        </div>
      </div>
    );
  },
};

/** A bar over its children, along their top edge. */
export const WrappingBar: Story = {
  render: () => (
    <div style={page}>
      <div style={region}>
        <PageLoader data-testid="page-loader-wrapping-bar" variant="bar">
          <Posts />
        </PageLoader>
      </div>
    </div>
  ),
};

/** `fill` covers the whole window, here a frame standing in for one. */
export const Fill: Story = {
  render: () => (
    <div style={page}>
      <Window>
        <PageLoader data-testid="page-loader-fill" fill label="Loading the page" showLabel />
      </Window>
    </div>
  ),
};

/**
 * With a delay nothing shows until the load has outlasted it: press the button
 * for a load of the length it names.
 */
export const Delayed: Story = {
  render: function Render() {
    const [loading, setLoading] = useState(false);
    const load = (ms: number) => {
      setLoading(true);
      window.setTimeout(() => setLoading(false), ms);
    };
    return (
      <div style={{ ...page, display: "grid", gap: "var(--spacing-space-04)" }}>
        <div style={{ display: "flex", gap: "var(--spacing-space-03)" }}>
          <Button intent="secondary" size="sm" onClick={() => load(150)}>
            A fast load
          </Button>
          <Button intent="secondary" size="sm" onClick={() => load(1500)}>
            A slow load
          </Button>
        </div>
        <div style={region}>
          <PageLoader data-testid="page-loader-delayed" loading={loading} delay={400}>
            <Posts />
          </PageLoader>
        </div>
      </div>
    );
  },
};
