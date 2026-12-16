import type { Meta, StoryObj } from "@storybook/react-vite";
import { Link, MapPin } from "lucide-react";
import { Button, Tabs } from "@ui-organized/react";
import {
  ProfileHeader,
  type ProfileHeaderProfile,
  type ProfileHeaderStat,
} from "@ui-organized/react-blocks";
import { drawnPicture } from "../galleryImages";

/** A made-up person, so the stories introduce no one real. The avatar shows their initials. */
const vinny: ProfileHeaderProfile = {
  name: "Vinny Rossi",
  handle: "@vinny",
  description: "Design lead, Platform team",
  bio: "Works on the design system and the tools around it. Usually found tidying tokens.",
  badge: "Admin",
  badgeTone: "info",
  details: [
    { label: "Lisbon", icon: MapPin },
    { label: "Joined March 2021", icon: "calendar" },
    { label: "vinny.example", icon: Link, href: "#site" },
  ],
};

const stats: ProfileHeaderStat[] = [
  { label: "Projects", value: "24" },
  { label: "Followers", value: "1,284", href: "#followers" },
  { label: "Following", value: "312", href: "#following" },
];

const actions = (
  <>
    <Button size="sm">Follow</Button>
    <Button size="sm" intent="secondary">
      Message
    </Button>
  </>
);

/** The page's own tabs: a Tabs list with no panels of its own here. */
const tabs = (
  <Tabs
    tabs={[
      { value: "overview", label: "Overview", content: null },
      { value: "projects", label: "Projects", count: 24, content: null },
      { value: "activity", label: "Activity", content: null },
    ]}
  />
);

const cover = <img src={drawnPicture("coast", 1600, 400)} alt="" width={1600} height={400} />;

/** A page's own padding, which an app shell gives its content. */
const page = { padding: 32, backgroundColor: "var(--color-surface-primary)" };

const meta: Meta<typeof ProfileHeader> = {
  title: "Components/App Blocks/ProfileHeader",
  component: ProfileHeader,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The top of a person's or a team's page: who they are, a few figures and the page's actions.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["plain", "cover"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    avatarSize: { control: "inline-radio", options: ["lg", "xl"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
  },
};

export default meta;
type Story = StoryObj<typeof ProfileHeader>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    profile: vinny,
    layout: "plain",
    align: "start",
    avatarSize: "xl",
    tone: "subtle",
    stats,
  },
};

/** On the page's own surface, inside a page that pads its content: the header adds no inset. */
export const Default: Story = {
  render: () => (
    <div style={page}>
      <ProfileHeader
        data-testid="profile-default"
        profile={vinny}
        stats={stats}
        actions={actions}
      />
    </div>
  ),
};

/** A picture across the top, the avatar riding up over it, and the page's tabs as the header's foot. */
export const Cover: Story = {
  render: () => (
    <ProfileHeader
      data-testid="profile-cover"
      layout="cover"
      cover={cover}
      profile={vinny}
      stats={stats}
      actions={actions}
      tabs={tabs}
    />
  ),
};

/** One centred column, for a team's page: a smaller avatar and no handle. */
export const Centered: Story = {
  render: () => (
    <ProfileHeader
      data-testid="profile-centered"
      tone="subtle"
      align="center"
      avatarSize="lg"
      profile={{
        name: "Platform team",
        description: "Design systems and developer tools",
        bio: "Twelve people keeping the shared tools sharp.",
        details: [{ label: "Lisbon and remote", icon: MapPin }],
      }}
      stats={[
        { label: "Members", value: "12" },
        { label: "Projects", value: "38" },
      ]}
      actions={<Button size="sm">Join team</Button>}
    />
  ),
};

/** A name alone: the least a header can show. */
export const Minimal: Story = {
  render: () => (
    <div style={page}>
      <ProfileHeader data-testid="profile-minimal" profile={{ name: "Vinny Rossi" }} />
    </div>
  ),
};

/** On the page's other mode, with tabs at its foot. */
export const Inverse: Story = {
  render: () => (
    <ProfileHeader
      data-testid="profile-inverse"
      tone="inverse"
      profile={vinny}
      stats={stats}
      actions={actions}
      tabs={tabs}
    />
  ),
};
