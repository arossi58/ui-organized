import { SIZES } from "../../src/cases/spec.js";
import { part, type BrowserScenario } from "./scenario.js";

/**
 * Tour has no unportalled half at all, so this is the first place the card is
 * compared anywhere.
 *
 * `Tour.Root` renders no element; the backdrop, spotlight, positioner, card,
 * arrow, title, description, progress text and action row all live in the
 * portal, which the SSR gate excludes outright. Everything below — `size`,
 * `variant`, `showProgress`, the Back/Next row, which button is `disabled`, the
 * "N of M" counter — is pinned here or nowhere.
 *
 * ── A `stepId` opens the tour ──────────────────────────────────────────────
 *
 * Every library runs zag 1.49, whose START clears the step before setting it,
 * so a tour rendered with a valid `stepId` opens and these cases compare a
 * running card: its state, its placement, its buttons. "no step" and "unknown
 * step id" stay closed, which is the other half of the contract. Until Ark
 * React 5.40, React's zag (1.41) kept every one of them closed, Svelte's and
 * Vue's (1.43) opened them, and the two were compared separately.
 *
 * ── Every step carries a `type` ─────────────────────────────────────────────
 *
 * A step with neither a `target` nor a `type` makes the machine throw
 * "Step one has no target or type" into the page, and the browser gate fails any
 * scenario that logs a page error. The SSR cases can leave it out because
 * nothing runs there; here it has to be said.
 */
const steps = [
  { id: "one", title: "One", description: "First step", type: "dialog" },
  { id: "two", title: "Two", description: "Second step", type: "dialog" },
  { id: "three", title: "Three", description: "Third step", type: "dialog" },
];

const regions = [
  part("tour", "backdrop"),
  part("tour", "spotlight"),
  part("tour", "positioner"),
];

const tour = (name: string, props: Record<string, unknown>): BrowserScenario => ({
  component: "Tour",
  name,
  props,
  steps: [],
  regions,
});

const scenarios: BrowserScenario[] = [
  // No step at all: the card renders empty, the progress reads "0 of 3", the
  // action row has no buttons in it, and the backdrop is `hidden` because there
  // is no step to ask for dimming.
  tour("no step", { steps, stepId: null }),
  // An id that names nothing is the same state, reached a different way — and
  // it is guarded by hand in every library, where an unguarded `start()` throws.
  tour("unknown step id", { steps, stepId: "nope" }),
  // The three positions in a sequence, which is what decides `disabled` on the
  // Back and Next buttons and what the counter reads. The last step's default
  // row is Back and Done, a primary dismiss action, so the tour can be
  // finished from its own buttons; it used to end on a disabled Next.
  tour("first step", { steps, stepId: "one" }),
  /**
   * Where focus starts. zag's focus trap takes the first tabbable control, the
   * close button; Angular focused the card itself, outline and all (#291).
   */
  {
    ...tour("first step: focus starts on the close button", { steps, stepId: "one" }),
    steps: [{ do: "awaitFocus", target: part("tour", "close-trigger") }],
  },
  tour("middle step", { steps, stepId: "two" }),
  tour("last step", { steps, stepId: "three" }),
  tour("done label", { steps, stepId: "three", doneLabel: "Finish" }),
  // One step is both the first and the last: Back is disabled and Done is not.
  tour("single step", { steps: steps.slice(0, 1), stepId: "one" }),
  /**
   * A `wait` step with no target is a pause for the app, not a card: zag 1.49
   * holds the tour in its `running.waiting` state, which is tagged closed, so
   * the card, backdrop and spotlight are all hidden and carry no placement.
   * What still shows is the step itself (`data-step`, `data-type="wait"`), and
   * the two counts that deliberately disagree: the progress text leaves the
   * step out ("0 of 1"), while Back and Next count it as a place in the
   * sequence and leave Next enabled.
   */
  tour("waiting step", {
    steps: [{ ...steps[0], type: "wait" }, steps[1]],
    stepId: "one",
  }),
  // A step that asks for no dimming: the backdrop is `hidden` while the card is
  // not, which is the one place the two come apart.
  tour("no backdrop", {
    steps: [{ ...steps[0], backdrop: false }, steps[1]],
    stepId: "one",
  }),
  // A caller's own action row. `skip` is one of the machine's named actions
  // (since zag 1.49; 1.41 made it `data-type="custom"`), with no disabled state.
  // Every action button's `aria-label` is its own label ("Skip", "Done"), never
  // zag's "close tour": the accessible name has to contain what the button says.
  tour("explicit actions", {
    steps: [
      { ...steps[0], actions: [{ label: "Skip", action: "skip" }] },
      { ...steps[1], actions: [{ label: "Done", action: "dismiss" }] },
    ],
    stepId: "one",
  }),
  // An action that names no `action` is documented as a Next. zag reads it as a
  // custom action with no function, so each library fills the default in: the
  // button is `data-type="next"`, primary, disabled on the last step like any
  // Next, and named by its own label.
  tour("action defaults to next", {
    steps: [{ ...steps[0], actions: [{ label: "Start" }] }, steps[1]],
    stepId: "one",
  }),
  tour("no progress", { steps, stepId: "one", showProgress: false }),
  // The size reaches two places at once: the card's recipe and the two action
  // buttons, which are the library Button projected through Ark's asChild.
  ...SIZES.map((size) => tour(`size/${size}`, { steps, stepId: "one", size })),
  ...(["default", "compact"] as const).map((variant) =>
    tour(`variant/${variant}`, { steps, stepId: "one", variant }),
  ),
  tour("spotlight radius", { steps, stepId: "one", spotlightRadius: 16 }),
  tour("prevent interaction", { steps, stepId: "one", preventInteraction: true }),
  tour("no dismissal", {
    steps,
    stepId: "one",
    closeOnEscape: false,
    closeOnInteractOutside: false,
  }),
];

export default scenarios;
