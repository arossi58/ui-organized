import type { Meta, StoryObj } from "@storybook/react-vite";
import { NavItem, NavSubItem, Sidebar } from "@ui-organized/react";
import { UIOrganizedBrand, UIOrganizedLogo } from "../brand";

/** Sidebar-like surface so the transparent nav items read against a panel. */
function NavSurface({
  children,
  collapsed = false,
}: {
  children: React.ReactNode;
  collapsed?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-space-02)",
        width: collapsed ? "72px" : "260px",
        padding: "var(--spacing-space-04)",
        borderRadius: "var(--radius-interactive)",
        background: "var(--color-surface-base)",
        border: "1px solid var(--color-border-primary)",
        transition: "width 200ms ease",
      }}
    >
      {children}
    </div>
  );
}

const meta: Meta<typeof NavItem> = {
  title: "Components/Navigation/Navigation",
  component: NavItem,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Navigation primitives for an application sidebar.",
      },
    },
  },
  argTypes: {
    icon: {
      control: "select",
      options: [undefined, "house", "settings", "user", "grid-2x2", "calendar", "mail"],
    },
    selected: { control: "boolean" },
    disabled: { control: "boolean" },
  },
  decorators: [
    // Most stories render against a fixed-width surface. Interactive stories that
    // manage their own surface (e.g. the collapse demo) opt out via `noSurface`.
    (Story, context) =>
      context.parameters.noSurface ? (
        <Story />
      ) : (
        <NavSurface>
          <Story />
        </NavSurface>
      ),
  ],
};

export default meta;
type Story = StoryObj<typeof NavItem>;

/* ─── Single main page item ──────────────────────────────────────────────────── */

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Dashboard",
    icon: "house",
    selected: false,
    disabled: false,
  },
};

export const Selected: Story = {
  args: {
    label: "Dashboard",
    icon: "house",
    selected: true,
  },
};

export const Disabled: Story = {
  args: {
    label: "Dashboard",
    icon: "house",
    disabled: true,
  },
};

export const WithoutIcon: Story = {
  args: {
    label: "Dashboard",
  },
};

/* ─── Collapsed icon-only rail ───────────────────────────────────────────────── */

/**
 * Collapsed rail. Hiding the label shrinks each item's width down to a square —
 * the height is unchanged from the expanded state and the icon sits inside even
 * padding on all four sides (rather than ballooning to fill the rail width).
 */
export const CollapsedRail: Story = {
  parameters: {
    noSurface: true,
    docs: {
      source: {
        code: `
<NavItem label="Home" icon="house" collapsed />
<NavItem label="Dashboard" icon="grid-2x2" selected collapsed />
<NavItem label="Messages" icon="mail" collapsed />
<NavItem label="Calendar" icon="calendar" collapsed />
<NavItem label="Settings" icon="settings" collapsed />
<NavItem label="Archived" icon="bookmark" disabled collapsed />
`.trim(),
      },
    },
  },
  render: () => (
    <NavSurface collapsed>
      <NavItem label="Home" icon="house" collapsed />
      <NavItem label="Dashboard" icon="grid-2x2" selected collapsed />
      <NavItem label="Messages" icon="mail" collapsed />
      <NavItem label="Calendar" icon="calendar" collapsed />
      <NavItem label="Settings" icon="settings" collapsed />
      <NavItem label="Archived" icon="bookmark" disabled collapsed />
    </NavSurface>
  ),
};

/**
 * Expanded vs. collapsed, side by side: collapsing changes only the width. Each
 * row keeps the exact same height, so the icons stay aligned across both rails.
 */
export const ExpandedVsCollapsed: Story = {
  parameters: {
    noSurface: true,
    docs: {
      source: {
        code: `
<NavItem label="Home" icon="house" />
<NavItem label="Dashboard" icon="grid-2x2" selected />
<NavItem label="Messages" icon="mail" />
<NavItem label="Settings" icon="settings" />

<NavItem label="Home" icon="house" collapsed />
<NavItem label="Dashboard" icon="grid-2x2" selected collapsed />
<NavItem label="Messages" icon="mail" collapsed />
<NavItem label="Settings" icon="settings" collapsed />
`.trim(),
      },
    },
  },
  render: () => (
    <div
      style={{
        display: "flex",
        gap: "var(--spacing-space-04)",
        alignItems: "flex-start",
      }}
    >
      <NavSurface>
        <NavItem label="Home" icon="house" />
        <NavItem label="Dashboard" icon="grid-2x2" selected />
        <NavItem label="Messages" icon="mail" />
        <NavItem label="Settings" icon="settings" />
      </NavSurface>
      <NavSurface collapsed>
        <NavItem label="Home" icon="house" collapsed />
        <NavItem label="Dashboard" icon="grid-2x2" selected collapsed />
        <NavItem label="Messages" icon="mail" collapsed />
        <NavItem label="Settings" icon="settings" collapsed />
      </NavSurface>
    </div>
  ),
};

/* ─── Expandable item with sub-pages ─────────────────────────────────────────── */

export const Expandable: Story = {
  parameters: {
    docs: {
      source: {
        code: `
<NavItem label="Reports" icon="grid-2x2" selected defaultExpanded>
  <NavSubItem label="Overview" selected />
  <NavSubItem label="Revenue" />
  <NavSubItem label="Traffic" />
  <NavSubItem label="Conversions" />
  <NavSubItem label="Retention" />
</NavItem>
`.trim(),
      },
    },
  },
  render: () => (
    <NavItem label="Reports" icon="grid-2x2" selected defaultExpanded>
      <NavSubItem label="Overview" selected />
      <NavSubItem label="Revenue" />
      <NavSubItem label="Traffic" />
      <NavSubItem label="Conversions" />
      <NavSubItem label="Retention" />
    </NavItem>
  ),
};

export const ExpandableCollapsed: Story = {
  parameters: {
    docs: {
      source: {
        code: `
<NavItem label="Reports" icon="grid-2x2">
  <NavSubItem label="Overview" />
  <NavSubItem label="Revenue" />
  <NavSubItem label="Traffic" />
</NavItem>
`.trim(),
      },
    },
  },
  render: () => (
    <NavItem label="Reports" icon="grid-2x2">
      <NavSubItem label="Overview" />
      <NavSubItem label="Revenue" />
      <NavSubItem label="Traffic" />
    </NavItem>
  ),
};

/* ─── Sub-item states (standalone) ───────────────────────────────────────────── */

export const SubItemStates: Story = {
  parameters: {
    docs: {
      source: {
        code: `
<NavSubItem label="Default" />
<NavSubItem label="Selected" selected />
<NavSubItem label="Disabled" disabled />
`.trim(),
      },
    },
  },
  render: () => (
    <>
      <NavSubItem label="Default" />
      <NavSubItem label="Selected" selected />
      <NavSubItem label="Disabled" disabled />
    </>
  ),
};

/* ─── Realistic sidebar nav ──────────────────────────────────────────────────── */

export const SidebarNav: Story = {
  parameters: {
    docs: {
      source: {
        code: `
<NavItem label="Home" icon="house" />
<NavItem label="Dashboard" icon="grid-2x2" selected defaultExpanded>
  <NavSubItem label="Overview" selected />
  <NavSubItem label="Activity" />
  <NavSubItem label="Insights" />
</NavItem>
<NavItem label="Messages" icon="mail" />
<NavItem label="Calendar" icon="calendar">
  <NavSubItem label="Upcoming" />
  <NavSubItem label="Past events" />
</NavItem>
<NavItem label="Team" icon="users" />
<NavItem label="Settings" icon="settings" />
<NavItem label="Archived" icon="bookmark" disabled />
`.trim(),
      },
    },
  },
  render: () => (
    <>
      <NavItem label="Home" icon="house" />
      <NavItem label="Dashboard" icon="grid-2x2" selected defaultExpanded>
        <NavSubItem label="Overview" selected />
        <NavSubItem label="Activity" />
        <NavSubItem label="Insights" />
      </NavItem>
      <NavItem label="Messages" icon="mail" />
      <NavItem label="Calendar" icon="calendar">
        <NavSubItem label="Upcoming" />
        <NavSubItem label="Past events" />
      </NavItem>
      <NavItem label="Team" icon="users" />
      <NavItem label="Settings" icon="settings" />
      <NavItem label="Archived" icon="bookmark" disabled />
    </>
  ),
};

/* ─── Links ──────────────────────────────────────────────────────────────────── */

/**
 * Rows given an `href` are real links, so a reader can open a page in a new tab
 * or copy its address. An item showing its sub-list stays a button, because a
 * click opens the list; its sub-items are the links. Disabled, a link keeps its
 * place and loses its `href`.
 */
export const Links: Story = {
  parameters: {
    docs: {
      source: {
        code: `
<NavItem label="Home" icon="house" href="/" />
<NavItem label="Dashboard" icon="grid-2x2" selected defaultExpanded>
  <NavSubItem label="Overview" href="/dashboard" selected />
  <NavSubItem label="Activity" href="/dashboard/activity" />
</NavItem>
<NavItem label="Messages" icon="mail" href="/messages" />
<NavItem label="Archived" icon="bookmark" href="/archived" disabled />
`.trim(),
      },
    },
  },
  // Hash links, so following one leaves the story where it is.
  render: () => (
    <>
      <NavItem label="Home" icon="house" href="#home" />
      <NavItem label="Dashboard" icon="grid-2x2" selected defaultExpanded>
        <NavSubItem label="Overview" href="#dashboard" selected />
        <NavSubItem label="Activity" href="#activity" />
      </NavItem>
      <NavItem label="Messages" icon="mail" href="#messages" />
      <NavItem label="Archived" icon="bookmark" href="#archived" disabled />
    </>
  ),
};

/* ─── Full Sidebar container ─────────────────────────────────────────────────── */

/** Full-height host so the sidebar's logo/nav/footer regions lay out correctly. */
function SidebarStage({ children }: { children: React.ReactNode }) {
  return <div style={{ height: "100vh", display: "flex" }}>{children}</div>;
}

const Wordmark = <UIOrganizedBrand size={28} />;
const Mark = <UIOrganizedLogo size={28} />;

const SidebarItems = (
  <>
    <NavItem label="Home" icon="house" />
    <NavItem label="Dashboard" icon="grid-2x2" selected defaultExpanded>
      <NavSubItem label="Overview" selected />
      <NavSubItem label="Activity" />
      <NavSubItem label="Insights" />
    </NavItem>
    <NavItem label="Messages" icon="mail" />
    <NavItem label="Calendar" icon="calendar">
      <NavSubItem label="Upcoming" />
      <NavSubItem label="Past events" />
    </NavItem>
    <NavItem label="Team" icon="users" />
    <NavItem label="Settings" icon="settings" />
  </>
);

/** The complete sidebar: logo slot, scrollable nav, and a footer slot. */
export const FullSidebar: Story = {
  parameters: {
    noSurface: true,
    layout: "fullscreen",
    docs: {
      source: {
        code: `
<Sidebar
  logo={<span className="brand"><Logo /> UI Organized</span>}
  logoCollapsed={<Logo />}
  footer={<NavItem label="Help & Support" icon="info" />}
>
  <NavItem label="Home" icon="house" />
  <NavItem label="Dashboard" icon="grid-2x2" selected defaultExpanded>
    <NavSubItem label="Overview" selected />
    <NavSubItem label="Activity" />
    <NavSubItem label="Insights" />
  </NavItem>
  <NavItem label="Messages" icon="mail" />
  <NavItem label="Calendar" icon="calendar">
    <NavSubItem label="Upcoming" />
    <NavSubItem label="Past events" />
  </NavItem>
  <NavItem label="Team" icon="users" />
  <NavItem label="Settings" icon="settings" />
</Sidebar>
`.trim(),
      },
    },
  },
  render: () => (
    <SidebarStage>
      <Sidebar
        logo={Wordmark}
        logoCollapsed={Mark}
        footer={<NavItem label="Help & Support" icon="info" />}
      >
        {SidebarItems}
      </Sidebar>
    </SidebarStage>
  ),
};

/**
 * Collapsible sidebar — pass `collapsible` and the expand/collapse toggle is
 * rendered (and wired up) in the footer automatically. Click it to collapse the
 * whole sidebar to an icon-only rail.
 */
export const CollapsibleSidebar: Story = {
  parameters: {
    noSurface: true,
    layout: "fullscreen",
    docs: {
      source: {
        code: `
<Sidebar
  collapsible
  logo={<span className="brand"><Logo /> UI Organized</span>}
  logoCollapsed={<Logo />}
  footer={<NavItem label="Help & Support" icon="info" />}
>
  <NavItem label="Home" icon="house" />
  <NavItem label="Dashboard" icon="grid-2x2" selected defaultExpanded>
    <NavSubItem label="Overview" selected />
    <NavSubItem label="Activity" />
    <NavSubItem label="Insights" />
  </NavItem>
  <NavItem label="Messages" icon="mail" />
  <NavItem label="Calendar" icon="calendar">
    <NavSubItem label="Upcoming" />
    <NavSubItem label="Past events" />
  </NavItem>
  <NavItem label="Team" icon="users" />
  <NavItem label="Settings" icon="settings" />
</Sidebar>
`.trim(),
      },
    },
  },
  render: () => (
    <SidebarStage>
      <Sidebar
        collapsible
        logo={Wordmark}
        logoCollapsed={Mark}
        footer={<NavItem label="Help & Support" icon="info" />}
      >
        {SidebarItems}
      </Sidebar>
    </SidebarStage>
  ),
};

/** Start collapsed — drive the collapsed state yourself via `defaultCollapsed`. */
export const SidebarStartCollapsed: Story = {
  parameters: {
    noSurface: true,
    layout: "fullscreen",
    docs: {
      source: {
        code: `
<Sidebar
  collapsible
  defaultCollapsed
  logo={<span className="brand"><Logo /> UI Organized</span>}
  logoCollapsed={<Logo />}
  footer={<NavItem label="Help & Support" icon="info" />}
>
  <NavItem label="Home" icon="house" />
  <NavItem label="Dashboard" icon="grid-2x2" selected defaultExpanded>
    <NavSubItem label="Overview" selected />
    <NavSubItem label="Activity" />
    <NavSubItem label="Insights" />
  </NavItem>
  <NavItem label="Messages" icon="mail" />
  <NavItem label="Calendar" icon="calendar">
    <NavSubItem label="Upcoming" />
    <NavSubItem label="Past events" />
  </NavItem>
  <NavItem label="Team" icon="users" />
  <NavItem label="Settings" icon="settings" />
</Sidebar>
`.trim(),
      },
    },
  },
  render: () => (
    <SidebarStage>
      <Sidebar
        collapsible
        defaultCollapsed
        logo={Wordmark}
        logoCollapsed={Mark}
        footer={<NavItem label="Help & Support" icon="info" />}
      >
        {SidebarItems}
      </Sidebar>
    </SidebarStage>
  ),
};
