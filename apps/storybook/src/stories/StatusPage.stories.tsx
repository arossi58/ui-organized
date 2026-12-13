import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchInput } from "@ui-organized/react";
import { StatusPage, type StatusPageAction } from "@ui-organized/react-blocks";

/** A drawn illustration, so the stories need no image file and render the same everywhere. */
const TOOLS =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" rx="24" fill="#eceef1"/><rect x="120" y="140" width="560" height="320" rx="16" fill="#ffffff"/><rect x="120" y="140" width="560" height="56" rx="16" fill="#dfe2e7"/><circle cx="156" cy="168" r="8" fill="#b8bec8"/><circle cx="184" cy="168" r="8" fill="#b8bec8"/><circle cx="212" cy="168" r="8" fill="#b8bec8"/><rect x="168" y="244" width="240" height="20" rx="8" fill="#c6cbd3"/><rect x="168" y="288" width="464" height="14" rx="6" fill="#dfe2e7"/><rect x="168" y="320" width="400" height="14" rx="6" fill="#dfe2e7"/><rect x="168" y="352" width="432" height="14" rx="6" fill="#dfe2e7"/><circle cx="600" cy="420" r="72" fill="#dfe2e7"/><path d="M572 420h56M600 392v56" stroke="#8a93a1" stroke-width="12" stroke-linecap="round"/></svg>`,
  );

const home: StatusPageAction = { label: "Back to home", href: "#home" };
const docs: StatusPageAction = { label: "Read the docs", href: "#docs" };

const meta: Meta<typeof StatusPage> = {
  title: "Components/Blocks/StatusPage",
  component: StatusPage,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A whole page for one outcome: not found, an error, a success or maintenance.",
      },
    },
  },
  argTypes: {
    status: { control: "inline-radio", options: ["not-found", "error", "success", "maintenance"] },
    layout: { control: "inline-radio", options: ["centered", "split"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof StatusPage>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    status: "not-found",
    layout: "centered",
    tone: "default",
    padding: "lg",
    width: "lg",
    code: "404",
    title: "Page not found",
    description: "The page you were looking for has moved, or never existed.",
    actions: [home, docs],
  },
};

/** A page that wasn't found: the code as a quiet figure, the title, and two ways out. */
export const Default: Story = {
  render: () => (
    <StatusPage
      data-testid="status-not-found"
      code="404"
      title="Page not found"
      description="The page you were looking for has moved, or never existed."
      actions={[home, docs]}
    />
  ),
};

/** Something failed. Announced as an alert, with the request's id under the actions for support. */
export const ServerError: Story = {
  render: () => (
    <StatusPage
      data-testid="status-error"
      status="error"
      code="500"
      title="Something went wrong"
      description="We couldn't load this page. Nothing you entered was lost."
      actions={[
        { label: "Try again", href: "#retry" },
        { label: "Contact support", href: "#support" },
      ]}
    >
      <p className="text-default-body-small" style={{ margin: 0 }}>
        Request <code>req_8f2c41</code>
      </p>
    </StatusPage>
  ),
};

/** Something worked. Announced as a status, at the start edge of a narrower column. */
export const Success: Story = {
  render: () => (
    <StatusPage
      data-testid="status-success"
      status="success"
      align="start"
      width="md"
      eyebrow="Order 1042"
      title="Your order is placed"
      description="We sent a receipt to your inbox. You can follow the order from your account."
      actions={[
        { label: "View order", href: "#order" },
        { label: "Keep browsing", href: "#home" },
      ]}
    />
  ),
};

/** Planned maintenance, with an illustration beside the text from 45rem and under it narrower. */
export const Split: Story = {
  render: () => (
    <StatusPage
      data-testid="status-split"
      status="maintenance"
      layout="split"
      title="Back in a few minutes"
      description="We are updating the site. Your work is saved and will be here when we return."
      actions={[{ label: "Check status", href: "#status" }]}
      media={<img src={TOOLS} alt="" width={800} height={600} />}
    />
  ),
};

/** On the page's other mode, with a search field under the actions. */
export const Inverse: Story = {
  render: () => (
    <StatusPage
      data-testid="status-inverse"
      tone="inverse"
      code="404"
      title="Page not found"
      description="Try a search, or head back to the start."
      actions={[home]}
    >
      <SearchInput aria-label="Search the site" placeholder="Search" />
    </StatusPage>
  ),
};
