import { AvatarLabel } from "@ui-organized/react";
import type { UsageExampleSet } from "./types";

const column = { display: "flex", flexDirection: "column" as const, gap: "var(--spacing-space-04)" };

export const avatarLabelExamples: UsageExampleSet = {
  "one-line": {
    layout: "padded",
    Do: () => <AvatarLabel name="Vinny Rossi" description="Engineering lead" />,
    Dont: () => (
      <div style={{ maxWidth: 240 }}>
        <AvatarLabel name="Vinny Rossi" description="Engineering lead, Platform team, vinny@example.com" />
      </div>
    ),
  },

  "one-size": {
    layout: "padded",
    Do: () => (
      <div style={column}>
        <AvatarLabel size="sm" name="Vinny Rossi" description="Owner" />
        <AvatarLabel size="sm" name="Tony Soprano" description="Editor" />
      </div>
    ),
    Dont: () => (
      <div style={column}>
        <AvatarLabel size="lg" name="Vinny Rossi" description="Owner" />
        <AvatarLabel size="sm" name="Tony Soprano" description="Editor" />
      </div>
    ),
  },
};
