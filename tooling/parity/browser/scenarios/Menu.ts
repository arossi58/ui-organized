import {
  openViaTrigger,
  part,
  staticScenarios,
  type BrowserScenario,
  type Step,
} from "./scenario.js";

const item = (value: string) => `${part("menu", "item")}[data-value="${value}"]`;
/** Opened with a click, so nothing is highlighted yet, and focus in the menu. */
const opened: Step[] = [
  ...openViaTrigger("menu"),
  { do: "awaitFocus", target: part("menu", "content") },
];
const press = (key: string, times = 1): Step[] =>
  Array.from({ length: times }, () => ({ do: "press", key }) as const);

const scenarios: BrowserScenario[] = [
  // The trigger before anything has happened to it: no `aria-controls` (the
  // content it names is not mounted in three of the four), no placement.
  ...staticScenarios("Menu", [{ name: "closed" }]),
  {
    component: "Menu",
    name: "open",
    steps: openViaTrigger("menu"),
    regions: [part("menu", "positioner"), "#mount"],
  },
  {
    component: "Menu",
    name: "keyboard highlight",
    // `[data-highlighted]` drives the item's entire hover treatment and is
    // unreachable without a keypress.
    //
    // Neither the focus wait nor the result wait is decoration. The first is the
    // precondition the keypress needs — see `awaitFocus`. The second closes the
    // case where every library is simply slower than the capture: without it all
    // three highlighted nothing and the case passed by comparing two absences.
    steps: [
      ...openViaTrigger("menu"),
      { do: "awaitFocus", target: part("menu", "content") },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${part("menu", "item")}[data-highlighted]` },
    ],
    regions: [part("menu", "positioner")],
  },
  /**
   * Opened from the keyboard, the menu highlights an end at once, as zag does:
   * Enter, Space and ArrowDown the first item, ArrowUp the last. A click opens
   * it with nothing highlighted (the "open" case above).
   */
  ...(["Enter", "ArrowUp"] as const).map(
    (key): BrowserScenario => ({
      component: "Menu",
      name: `opened with ${key}`,
      steps: [
        { do: "focus", target: part("menu", "trigger") },
        { do: "press", key },
        { do: "awaitFocus", target: part("menu", "content") },
        { do: "wait", target: `${part("menu", "item")}[data-highlighted]` },
      ],
      regions: [part("menu", "positioner"), "#mount"],
    }),
  ),
  {
    component: "Menu",
    name: "item chosen",
    /**
     * Choosing closes the menu and hands focus back to the trigger, and both are
     * visible in `#mount` alone: `aria-expanded`, `data-state`, and whatever the
     * machine puts on a trigger that has just been returned to.
     */
    steps: [
      ...openViaTrigger("menu"),
      { do: "click", target: `${part("menu", "item")}[data-value="a"]` },
      { do: "wait", target: `${part("menu", "trigger")}[data-state="closed"]` },
    ],
    regions: ["#mount"],
  },
  /**
   * The arrows stop at the ends rather than wrapping — zag's `loopFocus` is
   * off for a menu — so three presses down a two-item menu end on the last
   * item, and three up on the first. A port that wrapped ends on the other.
   */
  {
    component: "Menu",
    name: "keyboard: ArrowDown stops at the last item",
    steps: [
      ...opened,
      ...press("ArrowDown", 3),
      { do: "wait", target: `${item("b")}[data-highlighted]` },
    ],
    regions: [part("menu", "positioner")],
  },
  {
    component: "Menu",
    name: "keyboard: ArrowUp stops at the first item",
    steps: [
      ...opened,
      ...press("ArrowUp", 3),
      { do: "wait", target: `${item("a")}[data-highlighted]` },
    ],
    regions: [part("menu", "positioner")],
  },
  {
    component: "Menu",
    name: "type-ahead: a letter highlights the item it starts",
    steps: [...opened, ...press("d"), { do: "wait", target: `${item("b")}[data-highlighted]` }],
    regions: [part("menu", "positioner")],
  },
  {
    component: "Menu",
    // Mid-search, Space is a search character: "d " matches nothing, so the
    // highlight stays and the menu stays open, where a Space that chose would
    // have closed it.
    name: "type-ahead: Space continues a search in progress",
    steps: [
      ...opened,
      ...press("d"),
      { do: "wait", target: `${item("b")}[data-highlighted]` },
      ...press(" "),
      { do: "wait", target: `${part("menu", "content")}[data-state="open"]` },
    ],
    regions: [part("menu", "positioner"), "#mount"],
  },
];

export default scenarios;
