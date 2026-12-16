import { Button } from "@ui-organized/react";
import { ProfileHeader, type ProfileHeaderProps } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's name is an h3.
// `subtle`, so each header is inset from the edges of its card.

const shared = {
  tone: "subtle",
  headingLevel: 3,
  avatarSize: "lg",
} satisfies Partial<ProfileHeaderProps>;

const vinny: ProfileHeaderProps["profile"] = {
  name: "Vinny Rossi",
  handle: "@vinny",
  description: "Design lead",
};

export const profileHeaderExamples: UsageExampleSet = {
  "one-action": {
    layout: "fullscreen",
    Do: () => (
      <ProfileHeader
        {...shared}
        profile={vinny}
        actions={
          <>
            <Button size="sm">Follow</Button>
            <Button size="sm" intent="secondary">
              Message
            </Button>
          </>
        }
      />
    ),
    // Four buttons of one weight: nothing says which the page is for.
    Dont: () => (
      <ProfileHeader
        {...shared}
        profile={vinny}
        actions={
          <>
            <Button size="sm">Follow</Button>
            <Button size="sm">Message</Button>
            <Button size="sm">Share</Button>
            <Button size="sm">Report</Button>
          </>
        }
      />
    ),
  },

  "few-figures": {
    layout: "fullscreen",
    Do: () => (
      <ProfileHeader
        {...shared}
        profile={vinny}
        stats={[
          { label: "Projects", value: "24" },
          { label: "Followers", value: "1,284" },
        ]}
      />
    ),
    // Every count there is: the row wraps, and none of them stands out.
    Dont: () => (
      <ProfileHeader
        {...shared}
        profile={vinny}
        stats={[
          { label: "Projects", value: "24" },
          { label: "Followers", value: "1,284" },
          { label: "Following", value: "312" },
          { label: "Comments", value: "5,902" },
          { label: "Reactions", value: "18,440" },
          { label: "Days active", value: "1,731" },
          { label: "Drafts", value: "7" },
        ]}
      />
    ),
  },
};
