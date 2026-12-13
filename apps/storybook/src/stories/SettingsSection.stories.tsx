import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Input, Select, Switch, Tag, TextArea } from "@ui-organized/react";
import { SettingsSection, type SettingsSectionProps } from "@ui-organized/react-blocks";

type Status = NonNullable<SettingsSectionProps["status"]>;

const MESSAGES = {
  dirty: "You have unsaved changes.",
  saved: "Your changes are saved.",
  error: "We could not save your changes. Try again.",
} satisfies SettingsSectionProps["statusMessages"];

const ZONES = [
  { value: "lisbon", label: "Lisbon (GMT+0)" },
  { value: "berlin", label: "Berlin (GMT+1)" },
  { value: "tokyo", label: "Tokyo (GMT+9)" },
];

const frame = { maxWidth: "60rem", margin: "0 auto", padding: "2rem" } as const;
const stack = { display: "grid", gap: "2rem" } as const;

/**
 * A caller's side of a section: it holds the values, knows whether they differ
 * from what was saved, and plays the request with a timer. A name of "fail"
 * fails.
 */
function Profile(props: Partial<SettingsSectionProps>) {
  const [saved, setSaved] = useState({ name: "Rowan Hale", bio: "" });
  const [draft, setDraft] = useState(saved);
  const [request, setRequest] = useState<"saving" | "saved" | "error">();
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const dirty = draft.name !== saved.name || draft.bio !== saved.bio;
  const status: Status =
    request === "saving" || request === "error"
      ? request
      : dirty
        ? "dirty"
        : request === "saved"
          ? "saved"
          : "idle";
  const edit = (next: Partial<typeof draft>) => {
    setDraft((current) => ({ ...current, ...next }));
    setRequest(undefined);
  };

  return (
    <SettingsSection
      title="Profile"
      description="Your name and a line about you, shown beside what you write."
      status={status}
      statusMessages={MESSAGES}
      saveLabel="Save changes"
      resetLabel="Cancel"
      onSettingsSave={() => {
        setRequest("saving");
        timer.current = setTimeout(() => {
          if (/fail/i.test(draft.name)) return setRequest("error");
          setSaved(draft);
          setRequest("saved");
        }, 600);
      }}
      onSettingsReset={() => {
        setDraft(saved);
        setRequest(undefined);
      }}
      {...props}
    >
      <Input
        label="Full name"
        name="name"
        autoComplete="name"
        value={draft.name}
        onChange={(event) => edit({ name: event.target.value })}
      />
      <TextArea
        label="Bio"
        name="bio"
        rows={3}
        resize="vertical"
        helperText="A sentence or two."
        value={draft.bio}
        onChange={(event) => edit({ bio: event.target.value })}
      />
    </SettingsSection>
  );
}

const fields = (
  <>
    <Input label="Workspace name" defaultValue="UI Organized" />
    <Select label="Time zone" options={ZONES} defaultValue="lisbon" />
  </>
);

const meta: Meta<typeof SettingsSection> = {
  title: "Components/App Blocks/SettingsSection",
  component: SettingsSection,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "One titled group of settings, with a footer that knows whether there are unsaved changes.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["default", "card", "danger"] },
    layout: { control: "inline-radio", options: ["side", "stacked"] },
    status: { control: "inline-radio", options: ["idle", "dirty", "saving", "saved", "error"] },
    headingLevel: { control: "inline-radio", options: [1, 2, 3, 4, 5, 6] },
  },
  decorators: [
    (Story) => (
      <div style={frame}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SettingsSection>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "card",
    layout: "side",
    status: "dirty",
    headingLevel: 2,
    title: "Workspace",
    description: "The name and time zone everyone in the workspace sees.",
    saveLabel: "Save changes",
    resetLabel: "Cancel",
    statusMessages: MESSAGES,
    children: fields,
  },
};

/** The heading beside the controls. Change a field and the footer says so; save it, and it says that too. */
export const Default: Story = {
  render: () => <Profile data-testid="settings-default" as="form" />,
};

/** `card`: the same group in a Card, as a page of several reads best. */
export const InCard: Story = {
  render: () => (
    <div style={stack}>
      <Profile data-testid="settings-card" variant="card" as="form" />
      <SettingsSection
        variant="card"
        title="Notifications"
        description="What we email you about."
        actions={
          <Tag variant="success" appearance="subtle">
            On
          </Tag>
        }
      >
        <Switch label="Product updates" defaultChecked />
        <Switch label="Weekly summary" />
      </SettingsSection>
    </div>
  ),
};

/** `stacked`: the heading always above the controls, whatever the width. */
export const Stacked: Story = {
  render: () => (
    <SettingsSection
      data-testid="settings-stacked"
      variant="card"
      layout="stacked"
      title="Workspace"
      description="The name and time zone everyone in the workspace sees."
      actions={
        <Button intent="secondary" size="sm">
          View activity
        </Button>
      }
      status="dirty"
      statusMessages={MESSAGES}
      saveLabel="Save changes"
      resetLabel="Cancel"
      footer={<p>Changes apply to everyone in the workspace.</p>}
    >
      {fields}
    </SettingsSection>
  ),
};

/** Each status the footer has a line for: unsaved, saving, saved and failed. */
export const Statuses: Story = {
  render: () => (
    <div style={stack}>
      {(
        [
          ["dirty", "Workspace"],
          ["saving", "Billing contact"],
          ["saved", "Time zone"],
          ["error", "Support access"],
        ] as const
      ).map(([status, title]) => (
        <SettingsSection
          key={status}
          data-testid={`settings-${status}`}
          variant="card"
          title={title}
          description="Each section is its own region, so each needs its own title."
          status={status}
          statusMessages={MESSAGES}
          saveLabel="Save changes"
          resetLabel="Cancel"
        >
          <Input label={title} defaultValue="UI Organized" />
        </SettingsSection>
      ))}
    </div>
  ),
};

/** `danger`: a Card in the destructive colours. Its one action is the caller's own button, which opens their confirmation. */
export const Danger: Story = {
  render: () => (
    <SettingsSection
      data-testid="settings-danger"
      variant="danger"
      title="Delete this workspace"
      description="Erases its projects, files and members. This can't be undone."
      footer={<Button intent="destructive">Delete workspace</Button>}
    />
  ),
};

/** No footer at all: controls that save as they change need no save button. */
export const WithoutFooter: Story = {
  render: () => (
    <SettingsSection
      data-testid="settings-plain"
      title="Notifications"
      description="What we email you about. Each switch saves as you change it."
    >
      <Switch label="Product updates" defaultChecked />
      <Switch label="Weekly summary" />
      <Switch label="Security alerts" defaultChecked />
    </SettingsSection>
  ),
};
