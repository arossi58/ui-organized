import { part, type BrowserScenario } from "./scenario.js";

/**
 * The list, the panels and the two buttons that move between them.
 *
 * The SSR gate covers the resting states for the other three; Angular is
 * compared in the browser only, so they are repeated here, and the three
 * interactive cases at the end reach what a static render cannot: the step
 * actually changing, and a linear flow refusing to let it.
 */
const SIZES = ["sm", "md", "lg"] as const;
const STEPS = [
  { title: "One", content: "first" },
  { title: "Two", description: "second step", content: "second" },
  { title: "Three", content: "third" },
];
const trigger = (index: number) => `${part("steps", "trigger")}[id$=":${index}"]`;
/** The last step can't be reached yet, the way a linear Wizard hands Steps its steps ahead. */
const UNREACHABLE = [STEPS[0], STEPS[1], { ...STEPS[2], disabled: true }];

/** Every Steps case compares the whole mount. */
const steps = (
  name: string,
  props: Record<string, unknown>,
  interaction: Pick<BrowserScenario, "steps"> = { steps: [] },
): BrowserScenario => ({
  component: "Steps",
  name,
  props,
  regions: ["#mount"],
  ...interaction,
});

const scenarios: BrowserScenario[] = [
  steps("default", { steps: STEPS }),
  // Every step past the current one is `data-incomplete`, the ones before it
  // `data-complete`, and all three land on the trigger, the indicator and the
  // separator together.
  steps("current step", { steps: STEPS, defaultStep: 1 }),
  steps("all complete", { steps: STEPS, defaultStep: 3 }),
  steps("controlled step", { steps: STEPS, step: 2 }),
  steps("linear", { steps: STEPS, linear: true }),
  steps("no descriptions", { steps: [{ title: "One" }, { title: "Two" }] }),
  steps("single step", { steps: [{ title: "Only", content: "just this" }] }),
  // The panels, the completed panel and the two actions all disappear
  // together — the list is the whole component in this mode.
  steps("no content", { steps: STEPS, showContent: false }),
  steps("completed content", { steps: STEPS, completedContent: "All done" }),
  ...(["horizontal", "vertical"] as const).map((orientation) =>
    steps(`orientation/${orientation}`, { steps: STEPS, orientation }),
  ),
  ...(["numbered", "dotted"] as const).map((variant) =>
    steps(`variant/${variant}`, { steps: STEPS, variant }),
  ),
  // The size reaches two places at once: the root recipe and the intent of the
  // Back/Next buttons, which are the library Button projected through asChild.
  ...SIZES.map((size) => steps(`size/${size}`, { steps: STEPS, size })),
  steps("custom class", { steps: STEPS, className: "mine" }),
  steps("advanced", { steps: STEPS }, {
    /**
     * One press of Next, which moves five things at once: the panel that is
     * open, the step that is current, the one behind it that is now complete,
     * the separator between them, and `--percent` on the root.
     */
    steps: [
      { do: "click", target: part("steps", "next-trigger") },
      { do: "wait", target: `${trigger(1)}[data-current]` },
    ],
  }),
  steps("stepped back to", { steps: STEPS, defaultStep: 2 }, {
    steps: [
      { do: "click", target: part("steps", "prev-trigger") },
      { do: "wait", target: `${trigger(1)}[data-current]` },
    ],
  }),
  steps("linear ignores a jump", { steps: STEPS, linear: true }, {
    /**
     * The linear guard, which has no attribute of its own: clicking a step
     * ahead of the current one simply does nothing, so what is compared is that
     * *nothing moved*. The wait is on the first step still being current, which
     * would fail rather than time out if the click had been honoured.
     */
    steps: [
      { do: "click", target: trigger(2) },
      { do: "wait", target: `${trigger(0)}[data-current]` },
    ],
  }),
  // `aria-disabled` on the trigger, in the markup rather than set once
  // mounted, so it is there in a server render too (#252).
  steps("a step that can't be reached", { steps: UNREACHABLE }),
  steps("a step that can't be reached ignores a click", { steps: UNREACHABLE }, {
    // As with the linear guard: what is compared is that nothing moved.
    steps: [
      { do: "click", target: trigger(2), force: true },
      { do: "wait", target: `${trigger(0)}[data-current]` },
    ],
  }),
];

export default scenarios;
