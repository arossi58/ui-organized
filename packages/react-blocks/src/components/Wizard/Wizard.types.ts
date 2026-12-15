import type { ReactElement, ReactNode } from "react";
import type {
  BlockWizardDirection,
  BlockWizardLayout,
  BlockWizardStepData,
} from "@ui-organized/blocks-core";
import type { BlockAlign, BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** One step of a Wizard. */
export interface WizardStep extends BlockWizardStepData {
  /**
   * The step's fields. Only the current step's are rendered, so a field's
   * value has to live in the caller's own state to survive a step change.
   */
  content: ReactNode;
}

export interface WizardProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * The steps, in order. Each needs an `id` and a `title` of its own: the
   * indicator tells its steps apart by their titles.
   */
  steps: WizardStep[];
  /**
   * `stacked` puts the step indicator across the top; `sidebar` puts it down
   * the side from 45rem, and across the top below that. Defaults to `stacked`.
   */
  layout?: BlockWizardLayout;
  /** Whether the heading and the steps centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** The current step's id, controlled. */
  step?: string;
  /** The step shown at first. Defaults to the first step's id. */
  defaultStep?: string;
  /** Runs with a step's id whenever the wizard moves to it. */
  onStepChange?: (step: string) => void;
  /**
   * Asked before the wizard leaves a step forwards: `next`, or `complete` on
   * the last step. Return false, or a promise of it, to stay; showing why is
   * the caller's, in the step's own fields. While a promise is pending the
   * forward button shows loading and both buttons are disabled. A promise that
   * rejects stays too. Going back never asks.
   */
  validateStep?: (step: string, direction: BlockWizardDirection) => boolean | Promise<boolean>;
  /** Runs when the last step's forward button passes `validateStep`. */
  onWizardComplete?: () => void;
  /** Shows the forward button loading, and holds the wizard still, while the caller submits. Defaults to false. */
  completing?: boolean;
  /** The back button's text, such as "Back". */
  backLabel: string;
  /** The forward button's text on every step but the last, such as "Continue". */
  nextLabel: string;
  /** The forward button's text on the last step, such as "Create account". */
  completeLabel: string;
  /**
   * When true, the indicator's earlier steps go back and the later ones can't
   * be jumped to. False makes every step in the indicator a way to move; a
   * jump forwards asks `validateStep` about the current step first. Defaults
   * to true.
   */
  linear?: boolean;
  /**
   * What a screen reader hears after each step change, before the step's
   * title, with `{current}` and `{total}` in place of the numbers. Defaults to
   * "Step {current} of {total}".
   */
  stepLabel?: string;
  /** Shown under an optional step's title in the indicator. Defaults to "Optional". */
  optionalLabel?: string;
  /** Beside the buttons, at the start edge: a way out, such as "Save and exit". */
  footer?: ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
