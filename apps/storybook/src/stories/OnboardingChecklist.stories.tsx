import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import {
  OnboardingChecklist,
  type OnboardingChecklistProps,
  type OnboardingChecklistTask,
} from "@ui-organized/react-blocks";

const TASKS: OnboardingChecklistTask[] = [
  {
    id: "profile",
    title: "Add your photo",
    description: "So the team knows who they are talking to.",
    completed: true,
    actionLabel: "Edit profile",
    href: "#profile",
  },
  {
    id: "invite",
    title: "Invite your team",
    description: "Work goes faster with the people you work with.",
    completed: true,
    actionLabel: "Invite people",
  },
  {
    id: "project",
    title: "Create your first project",
    description: "A project keeps its tasks, files and notes in one place.",
    actionLabel: "New project",
  },
  {
    id: "connect",
    title: "Connect your calendar",
    description: "See deadlines beside your meetings.",
    actionLabel: "Connect",
  },
  { id: "guide", title: "Read the getting started guide", checkable: true },
];

const page = { padding: 32, maxInlineSize: 560 };

/**
 * A page's side: it holds the tasks, finishes one when its action is pressed
 * or it is ticked, and stops rendering the checklist when it is dismissed.
 */
function Steps(props: Partial<OnboardingChecklistProps> & { initial?: OnboardingChecklistTask[] }) {
  const { initial = TASKS, ...rest } = props;
  const [tasks, setTasks] = useState(initial);
  const [dismissed, setDismissed] = useState(false);
  const finish = (id: string, completed = true) =>
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, completed } : task)));
  if (dismissed) {
    return (
      <div style={page}>
        <Button size="sm" intent="secondary" onClick={() => setDismissed(false)}>
          Show the checklist again
        </Button>
      </div>
    );
  }
  return (
    <div style={page}>
      <OnboardingChecklist
        title="Get started"
        description="A few steps to set up your workspace."
        progressLabel="{completed} of {total} done"
        tasks={tasks}
        onTaskAction={(id) => finish(id)}
        onTaskCheckedChange={finish}
        dismissLabel="Dismiss getting started"
        onDismiss={() => setDismissed(true)}
        {...rest}
      />
    </div>
  );
}

const meta: Meta<typeof OnboardingChecklist> = {
  title: "Components/App Blocks/OnboardingChecklist",
  component: OnboardingChecklist,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "Steps to get started, with progress, that can be collapsed and dismissed.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof OnboardingChecklist>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    title: "Get started",
    description: "A few steps to set up your workspace.",
    progressLabel: "{completed} of {total} done",
    tasks: TASKS,
    collapsible: true,
    expandFirstIncomplete: true,
    dismissLabel: "Dismiss getting started",
  },
  decorators: [(Story) => <div style={page}>{Story()}</div>],
};

/** The first unfinished step open, the rest by title. Finishing one opens the next. */
export const Default: Story = {
  render: () => (
    <Steps
      data-testid="checklist-default"
      footer={
        <Button intent="link" size="sm" href="#guide">
          Read the full guide
        </Button>
      }
    />
  ),
};

/** Every step in full, with its description and action. */
export const AllSteps: Story = {
  render: () => (
    <Steps data-testid="checklist-all" expandFirstIncomplete={false} collapsible={false} />
  ),
};

/** Folded away under its header, the progress still in view. */
export const Collapsed: Story = {
  render: () => <Steps data-testid="checklist-collapsed" defaultOpen={false} />,
};

/** Every step done: the page's own message in place of the list. */
export const Complete: Story = {
  render: () => (
    <Steps
      data-testid="checklist-complete"
      initial={TASKS.map((task) => ({ ...task, completed: true }))}
      complete={
        <p className="text-default-body-medium" style={{ margin: 0 }}>
          You are all set. Dismiss this when you no longer need it.
        </p>
      }
    />
  ),
};
