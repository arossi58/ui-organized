import { part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { CART_CASES, CART_HELD } from "../fixtures/blockCart.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Cart in the browser: its cases as rendered, and what only a change shows.
 *
 * ── Changing a quantity ─────────────────────────────────────────────────────
 *
 * Each line's quantity is the library's NumberField, which reports a change
 * and writes the input's text a frame apart, so every such scenario waits on
 * `aria-valuenow` and then on focus (a stepper hands focus to the input; see
 * NumberField.ts). The fixture plays the caller (`held`, see blockCart.ts): it
 * sets the line's quantity and the status line's text, which is how a scenario
 * knows the block reported the change.
 *
 * ── Removing a line ─────────────────────────────────────────────────────────
 *
 * Focus moves once the line is gone: to the next line's remove button, to the
 * one before when the last went, and to the empty region when none are left.
 * Every removal scenario waits on that focus, since React moves it in an
 * effect and the ports a tick later.
 *
 * ── The drawer ──────────────────────────────────────────────────────────────
 *
 * The drawer renders its trigger alone until it is opened, and its popup
 * (`.block-cart--drawer`, portalled to the body) only while open. Steps wait
 * on focus before every keypress (zag listens for Escape a frame after
 * opening; see Sheet.ts).
 */
const line = (id: string) => `[data-cart-line="${id}"]`;
const input = (id: string) => `${line(id)} ${part("number-input", "input")}`;
const increment = (id: string) => `${line(id)} ${part("number-input", "increment-trigger")}`;
const decrement = (id: string) => `${line(id)} ${part("number-input", "decrement-trigger")}`;
const remove = (id: string) => `${line(id)} .block-cart__remove`;
const EMPTY = ".block-cart__empty";
const popup = ".block-cart--drawer";

/** Press the trigger and wait until the drawer is open, with focus inside. */
const openDrawer: Step[] = [
  { do: "click", target: part("dialog", "trigger") },
  { do: "wait", target: `${popup}[data-state="open"]` },
  { do: "awaitFocus", target: popup },
  { do: "wait", target: '#mount[aria-hidden="true"]' },
];

const OPEN_REGIONS = [part("dialog", "backdrop"), part("dialog", "positioner"), "#mount"];

const cart = (
  scenario: Omit<BrowserScenario, "component" | "regions"> & { regions?: string[] },
): BrowserScenario => ({ component: "Cart", regions: ["#mount"], ...scenario });

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Cart", CART_CASES),
  ...staticScenarios("Cart", [
    { name: "rtl: default", props: propsOf(CART_CASES, "default") },
    { name: "rtl: links", props: propsOf(CART_CASES, "links") },
    { name: "rtl: empty", props: propsOf(CART_CASES, "empty") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  cart({
    name: "quantity raised: the caller is told, and the field follows",
    props: CART_HELD.page,
    steps: [
      { do: "click", target: increment("meadow") },
      { do: "wait", target: `${input("meadow")}[aria-valuenow="3"]` },
      { do: "awaitFocus", target: input("meadow") },
    ],
  }),
  cart({
    // 1 is the least: the decrement stepper goes disabled there.
    name: "quantity lowered to its least",
    props: CART_HELD.page,
    steps: [
      { do: "click", target: decrement("meadow") },
      { do: "wait", target: `${input("meadow")}[aria-valuenow="1"]` },
      { do: "wait", target: `${decrement("meadow")}[data-disabled]` },
      { do: "awaitFocus", target: input("meadow") },
    ],
  }),
  cart({
    name: "quantity raised to the line's most",
    props: CART_HELD.page,
    steps: [
      { do: "click", target: increment("coast") },
      { do: "wait", target: `${input("coast")}[aria-valuenow="2"]` },
      { do: "awaitFocus", target: input("coast") },
      { do: "click", target: increment("coast") },
      { do: "wait", target: `${input("coast")}[aria-valuenow="3"]` },
      { do: "wait", target: `${increment("coast")}[data-disabled]` },
      { do: "awaitFocus", target: input("coast") },
    ],
  }),
  cart({
    // Nobody applies the change: the field still shows what was asked for.
    name: "quantity raised with no caller listening",
    props: CART_HELD.ignored,
    steps: [
      { do: "click", target: increment("meadow") },
      { do: "wait", target: `${input("meadow")}[aria-valuenow="3"]` },
      { do: "awaitFocus", target: input("meadow") },
    ],
  }),
  cart({
    // An ArrowUp in the field is a change like a stepper's.
    name: "quantity raised from the keyboard",
    props: CART_HELD.page,
    steps: [
      { do: "focus", target: input("dusk") },
      { do: "awaitFocus", target: input("dusk") },
      { do: "press", key: "ArrowUp" },
      { do: "wait", target: `${input("dusk")}[aria-valuenow="2"]` },
    ],
  }),
  cart({
    // Cleared, the field is empty and nothing is reported; leaving it puts the
    // line's quantity back.
    name: "quantity cleared, then left: the line's quantity comes back",
    props: CART_HELD.page,
    steps: [
      { do: "focus", target: input("coast") },
      { do: "awaitFocus", target: input("coast") },
      { do: "press", key: "Backspace" },
      { do: "wait", target: `${input("coast")}:not([aria-valuenow])` },
      { do: "press", key: "Tab" },
      { do: "awaitFocus", target: remove("coast") },
      { do: "wait", target: `${input("coast")}[aria-valuenow="1"]` },
    ],
  }),
  cart({
    name: "line removed: focus on the next line's remove button",
    props: CART_HELD.page,
    steps: [
      { do: "click", target: remove("meadow") },
      { do: "awaitHidden", target: line("meadow") },
      { do: "awaitFocus", target: remove("coast") },
    ],
  }),
  cart({
    name: "last line removed: focus on the one before",
    props: CART_HELD.page,
    steps: [
      { do: "click", target: remove("dusk") },
      { do: "awaitHidden", target: line("dusk") },
      { do: "awaitFocus", target: remove("coast") },
    ],
  }),
  cart({
    name: "rtl: line removed",
    dir: "rtl",
    props: CART_HELD.page,
    steps: [
      { do: "click", target: remove("coast") },
      { do: "awaitHidden", target: line("coast") },
      { do: "awaitFocus", target: remove("dusk") },
    ],
  }),
  cart({
    // The slot holds nothing to focus, so the region itself takes it.
    name: "only line removed: the empty state, with focus on it",
    props: CART_HELD.oneLine,
    steps: [
      { do: "click", target: remove("dusk") },
      { do: "wait", target: EMPTY },
      { do: "awaitFocus", target: EMPTY },
    ],
  }),
  cart({
    // Nobody removes the line: it stays, and so does focus.
    name: "remove pressed with no caller listening",
    props: CART_HELD.ignored,
    steps: [
      { do: "click", target: remove("meadow") },
      { do: "awaitFocus", target: remove("meadow") },
    ],
  }),
  cart({
    name: "drawer: opened",
    props: CART_HELD.drawer,
    steps: openDrawer,
    regions: OPEN_REGIONS,
  }),
  cart({
    name: "rtl: drawer opened",
    dir: "rtl",
    props: CART_HELD.drawer,
    steps: openDrawer,
    regions: OPEN_REGIONS,
  }),
  cart({
    // No trigger and no description: the dialog is described by nothing.
    name: "drawer: open from the start",
    props: CART_HELD.drawerOpen,
    steps: [
      { do: "wait", target: `${popup}[data-state="open"]` },
      { do: "awaitFocus", target: popup },
      { do: "wait", target: '#mount[aria-hidden="true"]' },
    ],
    regions: OPEN_REGIONS,
  }),
  cart({
    name: "drawer: opened empty",
    props: CART_HELD.drawerEmpty,
    steps: openDrawer,
    regions: OPEN_REGIONS,
  }),
  cart({
    name: "drawer: quantity raised",
    props: CART_HELD.drawer,
    steps: [
      ...openDrawer,
      { do: "click", target: increment("meadow") },
      { do: "wait", target: `${input("meadow")}[aria-valuenow="3"]` },
      { do: "awaitFocus", target: input("meadow") },
    ],
    regions: OPEN_REGIONS,
  }),
  cart({
    name: "drawer: line removed",
    props: CART_HELD.drawer,
    steps: [
      ...openDrawer,
      { do: "click", target: remove("meadow") },
      { do: "awaitHidden", target: line("meadow") },
      { do: "awaitFocus", target: remove("coast") },
    ],
    regions: OPEN_REGIONS,
  }),
  cart({
    // The way back to the shop is a button here, and closes the drawer.
    name: "drawer: the continue button closes it onto its trigger",
    props: CART_HELD.drawer,
    steps: [
      ...openDrawer,
      { do: "click", target: ".block-cart__continue" },
      { do: "awaitFocus", target: part("dialog", "trigger") },
      { do: "awaitHidden", target: popup },
    ],
    hidden: [popup],
  }),
  cart({
    name: "drawer: Escape closes it onto its trigger, and leaves nothing behind",
    props: CART_HELD.drawer,
    steps: [
      ...openDrawer,
      { do: "press", key: "Escape" },
      { do: "awaitFocus", target: part("dialog", "trigger") },
      { do: "awaitHidden", target: popup },
    ],
    hidden: [popup],
  }),
];

export default scenarios;
