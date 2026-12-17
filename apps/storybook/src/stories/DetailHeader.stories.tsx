import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { DetailHeader, type DetailHeaderBreadcrumb } from "@ui-organized/react-blocks";
import { drawnPicture } from "../galleryImages";

const HOUR = 60 * 60 * 1000;

/**
 * A start two days, six and a half hours and thirty seconds from when the
 * story renders. The countdown shows days, hours and minutes, which hold still
 * for the half minute before the minutes tick, so every capture reads 02:06:30.
 */
function useStart() {
  const [start] = useState(() => Date.now() + 54.5 * HOUR + 30_000);
  return start;
}

/** A drawn picture, so the stories fetch nothing and render the same everywhere. */
const picture = (scene: Parameters<typeof drawnPicture>[0], alt = "") => (
  <img src={drawnPicture(scene, 1600, 900)} alt={alt} width={1600} height={900} />
);

const POST_TRAIL: DetailHeaderBreadcrumb[] = [
  { label: "Home", href: "#home" },
  { label: "Blog", href: "#blog" },
  { label: "Laying out against the container" },
];

const BYLINE = {
  author: { name: "Vinny Rossi", description: "Design engineer" },
  date: "3 March 2026",
  dateTime: "2026-03-03",
  detail: "6 min read",
};

const meta: Meta<typeof DetailHeader> = {
  title: "Components/Blocks/DetailHeader",
  component: DetailHeader,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The top of one entry's page: its trail, tags, title, byline, facts, a countdown and a cover.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["stacked", "split", "cover"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    mediaPosition: { control: "inline-radio", options: ["start", "end"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof DetailHeader>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    layout: "stacked",
    align: "start",
    mediaPosition: "end",
    tone: "default",
    padding: "md",
    width: "lg",
    breadcrumbs: POST_TRAIL,
    tags: ["Guides", "Layout"],
    title: "Laying out against the container",
    description: "Why every block here steps at its own width, and never at the window's.",
    byline: BYLINE,
    media: picture("day"),
  },
};

/** A post: the trail, its tags, the title and lead, the byline, and the cover under them. */
export const Default: Story = {
  render: () => (
    <DetailHeader
      data-testid="detail-header"
      breadcrumbs={POST_TRAIL}
      tags={["Guides", "Layout"]}
      title="Laying out against the container"
      description="Why every block here steps at its own width, and never at the window's."
      byline={BYLINE}
      media={picture("day", "Blue ridges under a clear sky")}
    />
  ),
};

/** A case study: the facts in a row under the lead, and the media beside the text from md. */
export const Split: Story = {
  render: () => (
    <DetailHeader
      data-testid="detail-header-split"
      layout="split"
      tone="subtle"
      breadcrumbs={[
        { label: "Work", href: "#work" },
        { label: "A storefront that loads in a second" },
      ]}
      tags={["Case study"]}
      title="A storefront that loads in a second"
      description="A rebuild of the catalogue and the checkout, shipped in ten weeks."
      meta={[
        { label: "Client", value: "Ottermill", href: "#ottermill" },
        { label: "Year", value: "2026" },
        { label: "Role", value: "Design and build" },
      ]}
      actions={<Button>Read the case study</Button>}
      media={picture("meadow", "Green hills under a soft sun")}
    />
  ),
};

/** The media at the start instead, with the same text. */
export const SplitMediaStart: Story = {
  render: () => (
    <DetailHeader
      data-testid="detail-header-split-start"
      layout="split"
      mediaPosition="start"
      tags={["Case study"]}
      title="A storefront that loads in a second"
      description="A rebuild of the catalogue and the checkout, shipped in ten weeks."
      meta={[
        { label: "Client", value: "Ottermill" },
        { label: "Year", value: "2026" },
      ]}
      media={picture("dunes", "Sand dunes in warm light")}
    />
  ),
};

/**
 * An event over its cover: light text on a scrim whatever the image, with the
 * facts, a countdown to the start, and the actions.
 */
export const Cover: Story = {
  render: function Render() {
    const start = useStart();
    return (
      <DetailHeader
        data-testid="detail-header-cover"
        layout="cover"
        breadcrumbs={[{ label: "Events", href: "#events" }, { label: "Systems day" }]}
        tags={["Workshop", "In person"]}
        title="Systems day"
        description="A day of talks and hands-on sessions on building with one design system."
        meta={[
          { label: "Date", value: "14 March 2026" },
          { label: "Place", value: "Lisbon studio" },
          { label: "Price", value: "Free" },
        ]}
        countdown={{ to: start, parts: ["days", "hours", "minutes"] }}
        actions={
          <>
            <Button>Register</Button>
            <Button intent="secondary">Share</Button>
          </>
        }
        media={picture("frost", "Pale hills under a white sky")}
      />
    );
  },
};

/** Centred with no media, on an inverse band: the title carries the page. */
export const Centered: Story = {
  render: () => (
    <DetailHeader
      data-testid="detail-header-centered"
      align="center"
      tone="inverse"
      breadcrumbs={POST_TRAIL}
      tags={["Guides"]}
      title="Laying out against the container"
      description="Why every block here steps at its own width, and never at the window's."
      byline={BYLINE}
      actions={<Button intent="secondary">Share</Button>}
    />
  ),
};
