import { Button, Input, Switch } from "@ui-organized/react";
import { SettingsSection, type SettingsSectionProps } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const stack = { display: "grid", gap: "var(--spacing-space-05)" } as const;
const pad = { padding: "var(--spacing-space-05)" } as const;

const shared = {
  headingLevel: 3,
  variant: "card",
  saveLabel: "Save",
  status: "dirty",
} satisfies Partial<SettingsSectionProps>;

const profile = (
  <>
    <Input label="Full name" defaultValue="Vinny Rossi" />
    <Input label="Email" type="email" defaultValue="vinny@example.com" />
  </>
);

const notices = (
  <>
    <Switch defaultChecked label="Email me about replies" />
    <Switch label="Email me a weekly summary" />
  </>
);

export const settingsSectionExamples: UsageExampleSet = {
  groups: {
    layout: "fullscreen",
    Do: () => (
      <div style={{ ...stack, ...pad }}>
        <SettingsSection {...shared} title="Profile" description="How you appear to others.">
          <div style={stack}>{profile}</div>
        </SettingsSection>
        <SettingsSection {...shared} title="Notifications" description="What we email you about.">
          <div style={stack}>{notices}</div>
        </SettingsSection>
      </div>
    ),
    // Two subjects under one title, and one save a long way from the first field.
    Dont: () => (
      <div style={pad}>
        <SettingsSection {...shared} title="Settings">
          <div style={stack}>
            {profile}
            {notices}
            <Input label="Time zone" defaultValue="Lisbon" />
            <Input label="Language" defaultValue="English" />
          </div>
        </SettingsSection>
      </div>
    ),
  },

  danger: {
    layout: "fullscreen",
    Do: () => (
      <div style={{ ...stack, ...pad }}>
        <SettingsSection {...shared} title="Workspace">
          <Input label="Name" defaultValue="Field notes" />
        </SettingsSection>
        <SettingsSection
          variant="danger"
          headingLevel={3}
          title="Delete this workspace"
          description="Its pages and its members are removed for good."
          footer={<Button intent="destructive">Delete workspace</Button>}
        />
      </div>
    ),
    // The press that deletes everything, on the same line as the press that saves.
    Dont: () => (
      <div style={pad}>
        <SettingsSection
          {...shared}
          title="Workspace"
          footer={<Button intent="destructive">Delete workspace</Button>}
        >
          <Input label="Name" defaultValue="Field notes" />
        </SettingsSection>
      </div>
    ),
  },
};
