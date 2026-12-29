import { part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";

const item = (value: string) => `${part("menu", "item")}[data-value="${value}"]`;
/** Open with nothing highlighted, and focus in the menu. */
const opened: Step[] = [
  { do: "wait", target: `${part("menu", "content")}[data-state="open"]` },
  { do: "awaitFocus", target: part("menu", "content") },
];
const press = (key: string, times = 1): Step[] =>
  Array.from({ length: times }, () => ({ do: "press", key }) as const);

/**
 * Opened through `defaultOpen` rather than by right-clicking the trigger.
 *
 * A `Step` is a click, a hover, a keypress or a wait — there is no right-click,
 * and adding one would mean editing the shared step vocabulary for a single
 * component. `defaultOpen` reaches the same machine state through the same
 * public prop in every library, which is what this gate is comparing. With no
 * pointer to hang from, such a menu opens from the start corner of its trigger
 * area (#363); `parity.browser.spec.ts` checks where, and that a right-click
 * still places it at the pointer.
 */
const scenarios: BrowserScenario[] = [
  // Closed, and never right-clicked: the trigger area carries its identity and
  // `data-state="closed"` and nothing else.
  ...staticScenarios("ContextMenu", [{ name: "closed" }]),
  {
    component: "ContextMenu",
    name: "open",
    props: { defaultOpen: true },
    steps: [{ do: "wait", target: `${part("menu", "content")}[data-state="open"]` }],
    regions: [part("menu", "positioner"), "#mount"],
  },
  {
    component: "ContextMenu",
    name: "keyboard highlight",
    props: { defaultOpen: true },
    // `[data-highlighted]` drives the item's entire hover treatment and is
    // unreachable without a keypress. Focus is waited on first because the
    // frameworks move it into the content on different ticks — see `awaitFocus`.
    steps: [
      { do: "wait", target: `${part("menu", "content")}[data-state="open"]` },
      { do: "awaitFocus", target: part("menu", "content") },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${part("menu", "item")}[data-highlighted]` },
    ],
    regions: [part("menu", "positioner")],
  },
  // The menu machine's keys, as `Menu.ts` has them: arrows that stop at the
  // ends (`loopFocus` is off) and type-ahead.
  {
    component: "ContextMenu",
    name: "keyboard: ArrowDown stops at the last item",
    props: { defaultOpen: true },
    steps: [
      ...opened,
      ...press("ArrowDown", 3),
      { do: "wait", target: `${item("b")}[data-highlighted]` },
    ],
    regions: [part("menu", "positioner")],
  },
  {
    component: "ContextMenu",
    name: "keyboard: ArrowUp stops at the first item",
    props: { defaultOpen: true },
    steps: [
      ...opened,
      ...press("ArrowUp", 3),
      { do: "wait", target: `${item("a")}[data-highlighted]` },
    ],
    regions: [part("menu", "positioner")],
  },
  {
    component: "ContextMenu",
    name: "type-ahead: a letter highlights the item it starts",
    props: { defaultOpen: true },
    steps: [...opened, ...press("d"), { do: "wait", target: `${item("b")}[data-highlighted]` }],
    regions: [part("menu", "positioner")],
  },
];

export default scenarios;
