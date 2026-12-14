/**
 * OnboardingChecklist: the steps to get started, with progress, that can be
 * collapsed and dismissed.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/onboarding-checklist.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockOnboardingTaskData } from "./collab.js";

/** The block's English defaults for its screen-reader words. */
export const ONBOARDING_CHECKLIST_LABELS = {
  /** A finished task's state, in words beside its check. */
  completedLabel: "Completed",
  /** An unfinished task's state, in words beside its empty marker. */
  incompleteLabel: "Not completed",
  /** Read after the title on the header's toggle. */
  toggleLabel: "Show steps",
} as const;

/**
 * An OnboardingChecklist's root: whether every task is done, and whether its
 * header folds the list away. Not a section band, so it carries no section
 * classes.
 */
export const blockOnboardingChecklistStyles = cva("block-onboarding-checklist", {
  variants: {
    complete: {
      true: "block-onboarding-checklist--complete",
      false: "",
    },
    collapsible: {
      true: "block-onboarding-checklist--collapsible",
      false: "",
    },
  },
  defaultVariants: { complete: false, collapsible: true },
});

export type BlockOnboardingChecklistVariants = VariantProps<typeof blockOnboardingChecklistStyles>;

/** How far along the tasks are: how many are done, of how many, and that as a whole percentage. */
export function onboardingProgress(tasks: readonly Pick<BlockOnboardingTaskData, "completed">[]): {
  completed: number;
  total: number;
  percent: number;
} {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed === true).length;
  return { completed, total, percent: total === 0 ? 0 : Math.round((completed / total) * 100) };
}

/** The visible progress line: every `{completed}`, `{total}` and `{percent}` in `template` replaced. */
export function formatOnboardingProgress(
  template: string,
  progress: { completed: number; total: number; percent: number },
): string {
  return template
    .split("{completed}")
    .join(String(progress.completed))
    .split("{total}")
    .join(String(progress.total))
    .split("{percent}")
    .join(String(progress.percent));
}

/** The first task not yet done, or `undefined` when every one is. */
export function firstIncompleteTask<T extends Pick<BlockOnboardingTaskData, "completed">>(
  tasks: readonly T[],
): T | undefined {
  return tasks.find((task) => task.completed !== true);
}

/** Whether there are tasks and every one is done: the list gives way to `complete`. */
export function onboardingComplete(
  tasks: readonly Pick<BlockOnboardingTaskData, "completed">[],
): boolean {
  return tasks.length > 0 && tasks.every((task) => task.completed === true);
}

/**
 * A reader's choice of which task is open, while `expandFirstIncomplete`
 * keeps one open at a time. `id` is the task they opened, or `null` after
 * closing the open one; `anchor` is the first incomplete task's id when they
 * chose, so the choice lapses once that task is done.
 */
export interface OnboardingOpenChoice {
  id: string | null;
  anchor: string | undefined;
}

/**
 * The task that shows its description and action: the reader's own choice
 * while the first incomplete task is still the one it was when they chose,
 * and the first incomplete task otherwise (or none, when every one is done).
 */
export function onboardingOpenTask(
  tasks: readonly Pick<BlockOnboardingTaskData, "id" | "completed">[],
  choice: OnboardingOpenChoice | null | undefined,
): string | null {
  const first = firstIncompleteTask(tasks)?.id;
  if (choice != null && choice.anchor === first) {
    return choice.id != null && tasks.some((task) => task.id === choice.id) ? choice.id : null;
  }
  return first ?? null;
}
