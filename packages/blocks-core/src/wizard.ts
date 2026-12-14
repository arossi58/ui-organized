/**
 * Wizard: its class recipe, and the stepping every adapter shares, so a step's
 * id means the same position, the same neighbours and the same state in all
 * four frameworks.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockWizardLayout, BlockWizardStepData } from "./forms.js";

/**
 * A Wizard block's root, on top of the section classes: the indicator across
 * the top or down the side, whether the heading and the steps centre, and
 * whether the steps ahead can be jumped to.
 */
export const blockWizardStyles = cva("block-wizard", {
  variants: {
    layout: {
      stacked: "block-wizard--stacked",
      sidebar: "block-wizard--sidebar",
    } satisfies Record<BlockWizardLayout, string>,
    align: {
      start: "block-wizard--align-start",
      center: "block-wizard--align-center",
    },
    linear: {
      true: "block-wizard--linear",
      false: "",
    },
  },
  defaultVariants: { layout: "stacked", align: "start", linear: true },
});

export type BlockWizardVariants = VariantProps<typeof blockWizardStyles>;

/** Where a step is against the current one. */
export type BlockWizardStepState = "complete" | "current" | "upcoming";

/** Only what the stepping reads, so an adapter's richer steps fit too. */
type StepRef = Pick<BlockWizardStepData, "id">;

/**
 * A step's position by its id. An id the wizard doesn't have, `null` or unset
 * is the first step, so a stale `step` shows the start rather than nothing.
 * `-1` only when there are no steps at all.
 */
export function wizardIndex(steps: readonly StepRef[], id: string | null | undefined): number {
  if (steps.length === 0) return -1;
  const index = id == null ? -1 : steps.findIndex((step) => step.id === id);
  return index < 0 ? 0 : index;
}

/** The id of the step after `id`, or `null` on the last step. */
export function wizardNext(
  steps: readonly StepRef[],
  id: string | null | undefined,
): string | null {
  const index = wizardIndex(steps, id);
  return index < 0 ? null : (steps[index + 1]?.id ?? null);
}

/** The id of the step before `id`, or `null` on the first step. */
export function wizardPrevious(
  steps: readonly StepRef[],
  id: string | null | undefined,
): string | null {
  const index = wizardIndex(steps, id);
  return index <= 0 ? null : steps[index - 1]!.id;
}

/**
 * Whether the indicator may move from `current` to `target`. Never to the step
 * it is on, nor to one the wizard doesn't have. A linear wizard goes back
 * only: the steps ahead are reached through its forward button, one at a time.
 */
export function wizardCanGoTo(
  steps: readonly StepRef[],
  current: string | null | undefined,
  target: string,
  linear = true,
): boolean {
  const to = steps.findIndex((step) => step.id === target);
  if (to < 0) return false;
  const from = wizardIndex(steps, current);
  if (to === from) return false;
  return linear ? to < from : true;
}

/** A step's state against the current one: behind it, on it, or ahead of it. */
export function wizardStepState(
  steps: readonly StepRef[],
  current: string | null | undefined,
  id: string,
): BlockWizardStepState {
  const at = wizardIndex(steps, current);
  const index = steps.findIndex((step) => step.id === id);
  if (index === at) return "current";
  return index >= 0 && index < at ? "complete" : "upcoming";
}

/**
 * The live region's words for a step: every `{current}` in `template` replaced
 * by its number, counted from one, and every `{total}` by how many there are.
 */
export function wizardStepLabel(template: string, current: number, total: number): string {
  return template.split("{current}").join(String(current)).split("{total}").join(String(total));
}
