import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { BlockOnboardingTaskData } from "@ui-organized/blocks-core";
import type { RenderLink } from "../../types.js";

/** One step of getting started. */
export interface OnboardingChecklistTask extends Omit<BlockOnboardingTaskData, "description"> {
  /** What the step is for, under its title. */
  description?: ReactNode;
}

export interface OnboardingChecklistProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /**
   * The checklist's name, as a heading at `headingLevel`. It also names the
   * checklist, unless `aria-label` or `aria-labelledby` does. A collapsible
   * checklist draws it inside its toggle button, so keep it to text.
   */
  title: ReactNode;
  /** The title's heading level. Defaults to 3: a checklist sits in a page's section. Each task's title is one level below. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** A line under the title. */
  description?: ReactNode;
  /** The steps, in order. */
  tasks: OnboardingChecklistTask[];
  /**
   * The progress line over the bar: every `{completed}`, `{total}` and
   * `{percent}` is filled in, such as "{completed} of {total} done". Visible
   * copy, so required.
   */
  progressLabel: string;
  /** Runs with a task's id when its action, a button, is pressed. A task with an `href` is a link instead. */
  onTaskAction?: (id: string) => void;
  /** Runs with a `checkable` task's id and its next state when the reader ticks it. */
  onTaskCheckedChange?: (id: string, completed: boolean) => void;
  /** A finished task's state in words, beside its check. Defaults to "Completed". */
  completedLabel?: string;
  /** An unfinished task's state in words, beside its empty marker. Defaults to "Not completed". */
  incompleteLabel?: string;
  /** Whether the header folds the steps away. Defaults to true. */
  collapsible?: boolean;
  /** Whether the steps show, when the page holds it. Pair it with `onOpenChange`. */
  open?: boolean;
  /** Whether the steps show at first, when the checklist holds it. Defaults to true. */
  defaultOpen?: boolean;
  /** Runs with whether the steps show, after the reader presses the header. */
  onOpenChange?: (open: boolean) => void;
  /** Said after the title on the header's toggle. Defaults to "Show steps". */
  toggleLabel?: string;
  /** The close button's accessible name. The button shows only with it. */
  dismissLabel?: string;
  /** Runs when the close button is pressed. The checklist does not hide itself: stop rendering it. */
  onDismiss?: () => void;
  /** Shown in place of the steps once every task is done. */
  complete?: ReactNode;
  /** Under the steps, such as a link to the full guide. */
  footer?: ReactNode;
  /**
   * Shows the description and action of the first unfinished task alone, and
   * only the titles of the rest, which open one at a time when pressed.
   * Defaults to true. False shows every task in full.
   */
  expandFirstIncomplete?: boolean;
  /** Renders a task's link through your router: return an element, or `undefined` for a plain `<a href>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
