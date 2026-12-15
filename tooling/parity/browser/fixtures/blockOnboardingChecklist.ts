/**
 * The cases OnboardingChecklist is compared in, shared by the SSR spec
 * (`src/cases`) and the browser scenarios. Playwright loads the scenarios
 * without Vite, so this file imports types and nothing else: no `.svelte` or
 * `.vue` file, and no value from a package. `propsOf` comes from
 * `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `title`, `description` and a task's
 * `description` are text props in the ports. `as` stands for React's
 * `render`, as in `blockLayout.ts`.
 *
 * ── Callbacks ───────────────────────────────────────────────────────────────
 *
 * A dismiss button is drawn whenever `dismissLabel` is given, and a task
 * with an `actionLabel` and no `href` is a button whatever is listening, so
 * no case passes a callback: `onTaskAction`, `onTaskCheckedChange`,
 * `onOpenChange` and `onDismiss` are the ports' unit tests' to check. A task's
 * `href` is a plain link (no `renderLink`). A checkable task's checkbox
 * is held by its `completed`, as every task's state is the page's, so with no
 * `onTaskCheckedChange` a press leaves it as it was.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s: a case's `props.slots` maps slot
 * name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. OnboardingChecklist has two: `complete` (in place of the
 * list once every task is done) and `footer`.
 */
import type { BlockOnboardingTaskData } from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `complete`, `footer`. */
export type OnboardingChecklistCaseProps = {
  title: string;
  headingLevel?: HeadingLevel;
  description?: string;
  tasks: BlockOnboardingTaskData[];
  progressLabel: string;
  completedLabel?: string;
  incompleteLabel?: string;
  collapsible?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  toggleLabel?: string;
  dismissLabel?: string;
  expandFirstIncomplete?: boolean;
  as?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
};

const TASKS: BlockOnboardingTaskData[] = [
  {
    id: "photo",
    title: "Add a photo",
    description: "So people know you.",
    completed: true,
    actionLabel: "Edit profile",
    href: "#profile",
  },
  {
    id: "invite",
    title: "Invite your team",
    description: "Work goes faster together.",
    actionLabel: "Invite",
  },
  {
    id: "project",
    title: "Create a project",
    description: "Keep work in one place.",
    actionLabel: "New project",
    href: "#new",
  },
  { id: "guide", title: "Read the guide", checkable: true },
];

const DONE = TASKS.map((task) => ({ ...task, completed: true }));

const BASE: OnboardingChecklistCaseProps = {
  title: "Get started",
  tasks: TASKS,
  progressLabel: "{completed} of {total} done",
};

export const ONBOARDING_CHECKLIST_CASES: BlockCase<OnboardingChecklistCaseProps>[] = [
  // A <section> named by its h3, holding one Card: the header is a Collapsible's
  // trigger, the progress stays outside the panel, and the first unfinished
  // task is open.
  { name: "default", props: BASE },
  { name: "description", props: { ...BASE, description: "Set up your workspace." } },
  { name: "headingLevel/2", props: { ...BASE, headingLevel: 2 } },
  { name: "dismissLabel", props: { ...BASE, dismissLabel: "Dismiss" } },
  { name: "defaultOpen/false", props: { ...BASE, defaultOpen: false } },
  { name: "open/false", props: { ...BASE, open: false } },
  // Not collapsible: no trigger, the title is plain text, the body always shown.
  { name: "collapsible/false", props: { ...BASE, collapsible: false } },
  // Every task drawn in full, with no task triggers.
  { name: "expandFirstIncomplete/false", props: { ...BASE, expandFirstIncomplete: false } },
  { name: "both off", props: { ...BASE, collapsible: false, expandFirstIncomplete: false } },
  {
    name: "labels",
    props: {
      ...BASE,
      completedLabel: "Done",
      incompleteLabel: "To do",
      toggleLabel: "Steps",
      progressLabel: "{percent}% ({completed}/{total})",
    },
  },
  // Titles only: no task has anything to open.
  {
    name: "titles only",
    props: { ...BASE, tasks: TASKS.map(({ id, title, completed }) => ({ id, title, completed })) },
  },
  // Every task done: the success bar, the complete slot in place of the list.
  { name: "complete", props: { ...BASE, tasks: DONE, slots: { complete: "All set" } } },
  // Done, with nothing to say: the list stays, every task ticked.
  { name: "complete, no slot", props: { ...BASE, tasks: DONE } },
  { name: "no tasks", props: { ...BASE, tasks: [] } },
  { name: "footer", props: { ...BASE, slots: { footer: "Read the full guide" } } },
  {
    name: "everything",
    props: {
      ...BASE,
      description: "Set up your workspace.",
      dismissLabel: "Dismiss",
      slots: { footer: "Read the full guide" },
    },
  },
  { name: "as/div", props: { ...BASE, as: "div" } },
  // Named by aria-label: the title no longer names the section.
  { name: "aria-label", props: { ...BASE, "aria-label": "Onboarding" } },
];
