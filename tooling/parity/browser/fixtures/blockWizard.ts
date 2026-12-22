/**
 * The cases Wizard is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package.
 *
 * Text is passed as strings. A block has one tone case at most, to show it
 * hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. Wizard has two: `actions`
 *    (beside the heading) and `footer` (beside the buttons).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - A per-item rich field goes in the item as a string and renders with the
 *    name `item-<field>`. Wizard has one, on every step: a step's `content`, as
 *    `<div class="parity-slot" data-slot="item-content">Account fields</div>`.
 *    Only the current step's is in the document.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── `validate`: the one function prop ───────────────────────────────────────
 *
 * `validateStep` is a function, which a case can't hold, so a case names the
 * answer and every fixture builds the function:
 *
 *  - no `validate`: the block gets no `validateStep` at all.
 *  - `"pass"`: `() => true`.
 *  - `"fail"`: `() => false`.
 *  - `"pending"`: `() => new Promise(() => {})`, a promise that never answers,
 *    so the forward button stays loading and Back stays disabled.
 *
 * Like `slots`, `validate` is the fixture's to read, never a prop the block is
 * given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The indicator is the library Steps, always `orientation="horizontal"`,
 * `size="md"`, `variant="numbered"` and `showContent={false}`, never Steps'
 * own `linear`, with the current step's position as its controlled `step`.
 * Its items are `{ title, description }`, the description being
 * `optionalLabel` for an optional step and absent otherwise. The stylesheet
 * turns the list for `sidebar`; the markup is the same in both layouts.
 *
 * After mount, and after every step change, a linear wizard sets
 * `aria-disabled="true"` on each `.steps__trigger` ahead of the current step
 * and removes it from the rest; a free one (`linear: false`) sets none. The
 * server render has none. The scenarios wait for it.
 *
 * The live region (`p.block-wizard__status[role=status]`) is empty until the
 * first step change after mount, then reads `stepLabel` filled in, a colon, a
 * space and the step's title: "Step 2 of 3: Profile". The same change moves
 * focus to the step's title (`.block-wizard__step-title`, `tabindex="-1"`).
 */
import type {
  BlockAlign,
  BlockTone,
  BlockWizardLayout,
  BlockWizardStepData,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A step with its rich field: `content` renders as the `item-content` slot. */
export type ParityWizardStep = BlockWizardStepData & { content: string };

/** Slots: `actions`, `footer`. Item slot: `item-content`. Fixture-only: `validate`, `asData`. */
export type WizardCaseProps = {
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  steps: ParityWizardStep[];
  layout?: BlockWizardLayout;
  align?: BlockAlign;
  step?: string;
  defaultStep?: string;
  linear?: boolean;
  completing?: boolean;
  backLabel: string;
  nextLabel: string;
  completeLabel: string;
  stepLabel?: string;
  optionalLabel?: string;
  tone?: BlockTone;
  /** What `validateStep` answers. See "`validate`" above. */
  validate?: "pass" | "fail" | "pending";
  slots?: ParitySlots;
  /**
   * Each step's `content` as data, not a slot: React draws the string, and the
   * other libraries, given no `item-content`, draw each step's own (#221).
   */
  asData?: boolean;
};

export const WIZARD_STEPS: ParityWizardStep[] = [
  { id: "account", title: "Account", content: "Account fields" },
  {
    id: "profile",
    title: "Profile",
    description: "Tell us who you are.",
    optional: true,
    content: "Profile fields",
  },
  {
    id: "review",
    title: "Review",
    description: "Check it over.",
    content: "Review summary",
  },
];

const LABELS = { backLabel: "Back", nextLabel: "Continue", completeLabel: "Finish" };

const HEADING = {
  title: "Set up your account",
  description: "Three short steps.",
};

const BASE = { title: "Set up", steps: WIZARD_STEPS, ...LABELS };

export const WIZARD_CASES: BlockCase<WizardCaseProps>[] = [
  { name: "default", props: { ...HEADING, steps: WIZARD_STEPS, ...LABELS } },
  {
    name: "layout/sidebar",
    props: { ...HEADING, layout: "sidebar", steps: WIZARD_STEPS, ...LABELS },
  },
  // The middle step: a Back button, a step behind and a step ahead, a description.
  { name: "defaultStep", props: { ...BASE, defaultStep: "profile" } },
  // The last step: the forward button takes completeLabel, and nothing is ahead.
  { name: "last step", props: { ...BASE, defaultStep: "review" } },
  { name: "controlled step", props: { ...BASE, step: "profile" } },
  // An id the wizard doesn't have shows the first step.
  { name: "unknown step", props: { ...BASE, defaultStep: "billing" } },
  { name: "linear/false", props: { ...BASE, linear: false, defaultStep: "profile" } },
  {
    name: "layout/sidebar, linear/false",
    props: { ...BASE, layout: "sidebar", linear: false },
  },
  {
    name: "custom labels",
    props: {
      ...BASE,
      defaultStep: "profile",
      backLabel: "Previous",
      nextLabel: "Next",
      completeLabel: "Done",
      optionalLabel: "If you like",
      stepLabel: "{current}/{total}",
    },
  },
  { name: "completing", props: { ...BASE, defaultStep: "review", completing: true } },
  { name: "validate/pass", props: { ...BASE, validate: "pass" } },
  {
    name: "slots",
    props: {
      ...HEADING,
      steps: WIZARD_STEPS,
      ...LABELS,
      defaultStep: "profile",
      slots: { actions: "Need help?", footer: "Save and exit" },
    },
  },
  {
    name: "align/center",
    props: { ...HEADING, align: "center", steps: WIZARD_STEPS, ...LABELS },
  },
  {
    name: "layout/sidebar, align/center",
    props: { ...BASE, layout: "sidebar", align: "center", slots: { footer: "Save and exit" } },
  },
  // No title: no SectionHeader, and the step's title is an h2.
  { name: "no title", props: { steps: WIZARD_STEPS, ...LABELS } },
  {
    name: "headingLevel/3",
    props: { ...HEADING, headingLevel: 3, steps: WIZARD_STEPS, ...LABELS },
  },
  // One step: no Back button, the forward button completes, and nothing is ahead.
  { name: "single step", props: { title: "Set up", steps: WIZARD_STEPS.slice(0, 1), ...LABELS } },
  // No steps: the heading alone.
  { name: "no steps", props: { title: "Set up", steps: [], ...LABELS } },
  {
    name: "tone/inverse",
    props: { ...BASE, tone: "inverse", layout: "sidebar", defaultStep: "profile" },
  },
  // Each library draws a step's own `content` when it has no `item-content`.
  { name: "content as data", props: { ...BASE, defaultStep: "profile", asData: true } },
];
