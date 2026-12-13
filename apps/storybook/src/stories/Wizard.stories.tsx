import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, DescriptionList, Input } from "@ui-organized/react";
import { Wizard, type WizardProps, type WizardStep } from "@ui-organized/react-blocks";

const LABELS = { backLabel: "Back", nextLabel: "Continue", completeLabel: "Create workspace" };

const fields = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--spacing-space-05)",
} as const;

/** Steps whose fields hold nothing: enough for a picture, and for the controls panel. */
const STEPS: WizardStep[] = [
  {
    id: "account",
    title: "Your account",
    description: "We use this to sign you in.",
    content: (
      <div style={fields}>
        <Input label="Work email" type="email" name="email" autoComplete="email" />
        <Input label="Full name" name="name" autoComplete="name" />
      </div>
    ),
  },
  {
    id: "workspace",
    title: "Your workspace",
    description: "Where your team's work lives. You can rename it later.",
    content: (
      <div style={fields}>
        <Input label="Workspace name" name="workspace" />
        <Input label="Web address" name="address" startAddon="example.com/" />
      </div>
    ),
  },
  {
    id: "invite",
    title: "Invite your team",
    description: "Add the people you work with, or do it later.",
    optional: true,
    content: (
      <div style={fields}>
        <Input label="Email addresses" name="invites" helperText="Separate them with commas." />
      </div>
    ),
  },
  {
    id: "review",
    title: "Review",
    description: "Check the details before you create the workspace.",
    content: (
      <DescriptionList
        divided
        items={[
          { term: "Email", details: "ada@example.com" },
          { term: "Workspace", details: "Field notes" },
          { term: "Invited", details: "3 people" },
        ]}
      />
    ),
  },
];

interface Answers {
  email: string;
  name: string;
  workspace: string;
}

/**
 * A wizard a caller would write: the answers live in its own state, because
 * only the current step is rendered, and `validateStep` puts an error under
 * the field that stops it.
 */
function Signup(props: Partial<WizardProps>) {
  const [answers, setAnswers] = useState<Answers>({ email: "", name: "", workspace: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Answers, string>>>({});
  const [done, setDone] = useState(false);
  const set = <K extends keyof Answers>(key: K, value: Answers[K]) => {
    setAnswers((before) => ({ ...before, [key]: value }));
    setErrors((before) => ({ ...before, [key]: undefined }));
  };

  const validateStep = (step: string) => {
    const found: typeof errors = {};
    if (step === "account") {
      if (!answers.email.includes("@")) found.email = "Enter your work email.";
      if (answers.name.trim() === "") found.name = "Enter your name.";
    }
    if (step === "workspace" && answers.workspace.trim() === "")
      found.workspace = "Give the workspace a name.";
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const steps: WizardStep[] = [
    {
      id: "account",
      title: "Your account",
      description: "We use this to sign you in.",
      content: (
        <div style={fields}>
          <Input
            label="Work email"
            type="email"
            name="email"
            autoComplete="email"
            value={answers.email}
            onChange={(event) => set("email", event.target.value)}
            error={errors.email}
          />
          <Input
            label="Full name"
            name="name"
            autoComplete="name"
            value={answers.name}
            onChange={(event) => set("name", event.target.value)}
            error={errors.name}
          />
        </div>
      ),
    },
    {
      id: "workspace",
      title: "Your workspace",
      description: "Where your team's work lives. You can rename it later.",
      content: (
        <div style={fields}>
          <Input
            label="Workspace name"
            name="workspace"
            value={answers.workspace}
            onChange={(event) => set("workspace", event.target.value)}
            error={errors.workspace}
          />
        </div>
      ),
    },
    {
      id: "review",
      title: "Review",
      description: "Check the details before you create the workspace.",
      content: (
        <DescriptionList
          divided
          items={[
            { term: "Email", details: answers.email },
            { term: "Name", details: answers.name },
            { term: "Workspace", details: answers.workspace },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <Wizard
        eyebrow="Get started"
        title="Create your workspace"
        description="Three short steps, and you can go back at any point."
        steps={steps}
        validateStep={validateStep}
        onWizardComplete={() => setDone(true)}
        {...LABELS}
        {...props}
      />
      {done && (
        <p data-testid="wizard-done" style={{ padding: "var(--spacing-space-05)" }}>
          Workspace created.
        </p>
      )}
    </>
  );
}

const meta: Meta<typeof Wizard> = {
  title: "Components/Blocks/Wizard",
  component: Wizard,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A form split into steps, with an indicator of where the reader is.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["stacked", "sidebar"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
    steps: { control: false },
    footer: { control: false },
    actions: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Wizard>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    layout: "stacked",
    align: "start",
    linear: true,
    completing: false,
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Get started",
    title: "Create your workspace",
    description: "Four short steps, and you can go back at any point.",
    steps: STEPS,
    ...LABELS,
    stepLabel: "Step {current} of {total}",
    optionalLabel: "Optional",
  },
};

/** The indicator across the top. Each step checks its own fields before the next opens. */
export const Default: Story = {
  render: () => <Signup data-testid="wizard" />,
};

/** The indicator down the side, an optional step, and a way out beside the buttons. */
export const Sidebar: Story = {
  render: () => (
    <Wizard
      data-testid="wizard-sidebar"
      layout="sidebar"
      tone="subtle"
      title="Create your workspace"
      description="Four short steps, and you can go back at any point."
      steps={STEPS}
      defaultStep="invite"
      footer={<Button intent="link-neutral">Save and exit</Button>}
      {...LABELS}
    />
  ),
};

/** `linear={false}`: every step in the indicator is a way to move, for a form a reader edits in any order. */
export const AnyOrder: Story = {
  render: () => (
    <Wizard
      data-testid="wizard-any-order"
      linear={false}
      title="Edit your workspace"
      steps={STEPS}
      defaultStep="workspace"
      backLabel="Back"
      nextLabel="Continue"
      completeLabel="Save changes"
    />
  ),
};

/** The last step, centred: the forward button takes `completeLabel`. */
export const LastStep: Story = {
  render: () => (
    <Wizard
      data-testid="wizard-last"
      align="center"
      title="Create your workspace"
      steps={STEPS}
      defaultStep="review"
      {...LABELS}
    />
  ),
};

/** An inverse band: the indicator, the fields and the buttons follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Wizard
      data-testid="wizard-inverse"
      tone="inverse"
      layout="sidebar"
      title="Create your workspace"
      steps={STEPS}
      defaultStep="workspace"
      footer={<Button intent="link-neutral">Save and exit</Button>}
      {...LABELS}
    />
  ),
};
