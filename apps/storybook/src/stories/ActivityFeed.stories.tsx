import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, EmptyState } from "@ui-organized/react";
import {
  ActivityFeed,
  type ActivityFeedGroup,
  type ActivityFeedItem,
} from "@ui-organized/react-blocks";

const vinny = { name: "Vinny Rossi" };
const bobby = { name: "Bobby Baccalieri" };
const artie = { name: "Artie Bucco" };

const GROUPS: ActivityFeedGroup[] = [
  {
    title: "Today",
    items: [
      {
        id: "a1",
        actor: vinny,
        text: "Vinny Rossi closed order 1042",
        date: "10 minutes ago",
        dateTime: "2026-12-13T10:50",
        href: "#order-1042",
        unread: true,
      },
      {
        id: "a2",
        actor: bobby,
        text: "Bobby Baccalieri commented on the spring catalogue",
        detail: "Can we move the plant guide to the first page?",
        date: "2 hours ago",
        dateTime: "2026-12-13T09:00",
        href: "#catalogue",
        unread: true,
      },
      {
        id: "a3",
        icon: "download",
        tone: "success",
        text: "The November export is ready",
        date: "3 hours ago",
        dateTime: "2026-12-13T08:00",
        href: "#exports",
      },
    ],
  },
  {
    title: "Yesterday",
    items: [
      {
        id: "a4",
        actor: artie,
        text: "Artie Bucco invited two people to the team",
        date: "Yesterday at 16:12",
        dateTime: "2026-12-12T16:12",
        href: "#team",
      },
      {
        id: "a5",
        icon: "triangle-alert",
        tone: "caution",
        text: "A payment needs a second look",
        date: "Yesterday at 09:30",
        dateTime: "2026-12-12T09:30",
        href: "#payments",
      },
    ],
  },
];

const HISTORY: ActivityFeedItem[] = [
  {
    id: "h1",
    icon: "circle-check-big",
    tone: "success",
    text: "Order delivered",
    date: "13 Dec, 14:02",
  },
  { id: "h2", tone: "info", text: "Out for delivery", date: "13 Dec, 08:15" },
  { id: "h3", text: "Shipped from the warehouse", date: "12 Dec, 17:40" },
  {
    id: "h4",
    tone: "caution",
    text: "Address checked by Bobby Baccalieri",
    detail: "The flat number was missing.",
    date: "12 Dec, 11:05",
  },
  { id: "h5", text: "Order placed", date: "11 Dec, 19:22" },
];

/** A page's own padding, and a width a dashboard's grid might give one card. */
const page = { padding: 32, maxInlineSize: 640 };

const meta: Meta<typeof ActivityFeed> = {
  title: "Components/App Blocks/ActivityFeed",
  component: ActivityFeed,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A list of things that happened, newest first, grouped by day.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["feed", "timeline"] },
  },
};

export default meta;
type Story = StoryObj<typeof ActivityFeed>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    title: "Activity",
    description: "What your team did this week.",
    variant: "feed",
    groups: GROUPS,
    unreadCount: 2,
    markAllReadLabel: "Mark all as read",
  },
  decorators: [(Story) => <div style={page}>{Story()}</div>],
};

/** Grouped by day, two unread. Marking all read clears the dots and the count; the page holds the items. */
export const Default: Story = {
  render: function Render() {
    const [groups, setGroups] = useState(GROUPS);
    const unread = groups.flatMap((group) => group.items).filter((item) => item.unread).length;
    return (
      <div style={page}>
        <ActivityFeed
          data-testid="feed-default"
          title="Activity"
          description="What your team did this week."
          groups={groups}
          unreadCount={unread}
          markAllReadLabel="Mark all as read"
          onMarkAllRead={() =>
            setGroups((all) =>
              all.map((group) => ({
                ...group,
                items: group.items.map((item) => ({ ...item, unread: false })),
              })),
            )
          }
          footer={
            <Button intent="link" size="sm" href="#activity">
              View all activity
            </Button>
          }
        />
      </div>
    );
  },
};

/** A rail of markers: an order's history, each step in its tone. */
export const Timeline: Story = {
  render: () => (
    <div style={page}>
      <ActivityFeed
        data-testid="feed-timeline"
        title="Order history"
        variant="timeline"
        items={HISTORY}
      />
    </div>
  ),
};

/** The body of a notifications panel: narrow, each item a button that marks itself read. */
export const Notifications: Story = {
  render: function Render() {
    const [items, setItems] = useState(
      GROUPS[0]!.items.map((item) => ({ ...item, href: undefined })),
    );
    const [opened, setOpened] = useState<string | null>(null);
    const unread = items.filter((item) => item.unread).length;
    return (
      <div style={{ ...page, maxInlineSize: 400 }}>
        <ActivityFeed
          data-testid="feed-notifications"
          title="Notifications"
          headingLevel={2}
          items={items}
          unreadCount={unread}
          markAllReadLabel="Mark all as read"
          onMarkAllRead={() => setItems((all) => all.map((item) => ({ ...item, unread: false })))}
          onItemActivate={(id) => {
            setOpened(id);
            setItems((all) =>
              all.map((item) => (item.id === id ? { ...item, unread: false } : item)),
            );
          }}
        />
        <p
          className="text-default-body-small"
          data-testid="opened"
          style={{ marginBlockStart: 16 }}
        >
          {opened ? `Opened ${opened}` : "Nothing opened"}
        </p>
      </div>
    );
  },
};

/** More on its way: skeleton rows under what is there, and the body marked busy. */
export const Loading: Story = {
  render: () => (
    <div style={page}>
      <ActivityFeed
        data-testid="feed-loading"
        title="Activity"
        groups={GROUPS.slice(0, 1)}
        loading
      />
    </div>
  ),
};

/** Nothing yet: the page's own EmptyState in place of the list. */
export const Empty: Story = {
  render: () => (
    <div style={page}>
      <ActivityFeed
        data-testid="feed-empty"
        title="Notifications"
        items={[]}
        empty={
          <EmptyState
            size="sm"
            headingLevel={3}
            title="You're all caught up"
            description="New activity shows up here."
          />
        }
      />
    </div>
  ),
};
