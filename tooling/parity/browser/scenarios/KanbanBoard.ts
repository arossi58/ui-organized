import { part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { KANBAN_BOARD_CASES } from "../fixtures/blockKanbanBoard.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * KanbanBoard in the browser: its cases as rendered, and what only a move shows.
 *
 * ── The Move menu ───────────────────────────────────────────────────────────
 *
 * Each card's Move button is the library Menu's trigger, and the menu's
 * content is rendered only while it is open, so a closed board has no menu in
 * it at all. Opening waits on the content's `data-state` and then on focus
 * inside it (zag moves focus a frame after opening; see Menu.ts) before any
 * keypress.
 *
 * ── A move ──────────────────────────────────────────────────────────────────
 *
 * The fixture plays the caller (`held`, see blockKanbanBoard.ts): it applies
 * blocks-core's `kanbanMove`. Once the card lands, the block fills its polite
 * live region and puts focus back on the moved card's Move button, which is
 * how a scenario knows the move went through. React does both in an effect,
 * the ports a tick later, so every move waits on that focus.
 *
 * Dragging is not here: it is a mouse-only path whose drop line is drawn from
 * pointer coordinates, and the interaction spec covers it in Chromium.
 */
const card = (id: string) => `[data-kanban-card="${id}"]`;
const move = (id: string) => `[data-kanban-move="${id}"]`;
const lane = (id: string) => `.block-kanban-board__lane[data-column-id="${id}"]`;
const item = (value: string) => `${part("menu", "item")}[data-value="${value}"]`;
const STATUS = ".block-kanban-board__status";
const HELD = propsOf(KANBAN_BOARD_CASES, "held");

/** Open a card's Move menu and wait until focus is inside it. */
const openMove = (id: string): Step[] => [
  { do: "click", target: move(id) },
  { do: "wait", target: `${part("menu", "content")}[data-state="open"]` },
  { do: "awaitFocus", target: part("menu", "content") },
];

const board = (
  scenario: Omit<BrowserScenario, "component" | "regions"> & { regions?: string[] },
): BrowserScenario => ({ component: "KanbanBoard", regions: ["#mount"], ...scenario });

const scenarios: BrowserScenario[] = [
  ...staticScenarios("KanbanBoard", KANBAN_BOARD_CASES),
  ...staticScenarios("KanbanBoard", [
    { name: "rtl: default", props: propsOf(KANBAN_BOARD_CASES, "default") },
    { name: "rtl: over limit", props: propsOf(KANBAN_BOARD_CASES, "over limit") },
    { name: "rtl: readOnly", props: propsOf(KANBAN_BOARD_CASES, "readOnly") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  board({
    // A middle card: up, down, a separator, then the two other columns.
    name: "Move menu opened",
    props: HELD,
    steps: openMove("venue"),
    regions: [part("menu", "positioner"), "#mount"],
  }),
  board({
    // The first card has no "Move up"; a column's last has no "Move down".
    name: "Move menu opened on a column's first card",
    props: HELD,
    steps: openMove("brief"),
    regions: [part("menu", "positioner")],
  }),
  board({
    // Opened with Enter, the menu highlights its first item, as zag does.
    name: "Move menu opened from the keyboard",
    props: HELD,
    steps: [
      { do: "focus", target: move("venue") },
      { do: "press", key: "Enter" },
      { do: "awaitFocus", target: part("menu", "content") },
      { do: "wait", target: `${part("menu", "item")}[data-highlighted]` },
    ],
    regions: [part("menu", "positioner")],
  }),
  board({
    name: "Move menu highlighted from the keyboard",
    props: HELD,
    steps: [
      ...openMove("venue"),
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${part("menu", "item")}[data-highlighted]` },
    ],
    regions: [part("menu", "positioner")],
  }),
  board({
    name: "Move menu closed with Escape: focus back on the Move button",
    props: HELD,
    steps: [
      ...openMove("venue"),
      { do: "press", key: "Escape" },
      { do: "awaitHidden", target: part("menu", "content") },
      { do: "awaitFocus", target: move("venue") },
    ],
  }),
  board({
    name: "card moved down: announced, focus on its Move button",
    props: HELD,
    steps: [
      ...openMove("brief"),
      { do: "click", target: item("down") },
      { do: "wait", target: `${lane("todo")} ${card("brief")}:nth-child(2)` },
      { do: "awaitFocus", target: move("brief") },
      { do: "wait", target: `${STATUS}:not(:empty)` },
    ],
  }),
  board({
    name: "card moved up",
    props: HELD,
    steps: [
      ...openMove("dates"),
      { do: "click", target: item("up") },
      { do: "wait", target: `${lane("todo")} ${card("dates")}:nth-child(2)` },
      { do: "awaitFocus", target: move("dates") },
      { do: "wait", target: `${STATUS}:not(:empty)` },
    ],
  }),
  board({
    // Into "Doing", which is then at its limit's count: "2 of 2".
    name: "card moved to another column",
    props: HELD,
    steps: [
      ...openMove("venue"),
      { do: "click", target: item("column:doing") },
      { do: "wait", target: `${lane("doing")} ${card("venue")}` },
      { do: "awaitFocus", target: move("venue") },
      { do: "wait", target: `${STATUS}:not(:empty)` },
    ],
  }),
  board({
    // The empty column's placeholder goes; the column the card left keeps its others.
    name: "card moved to the empty column",
    props: HELD,
    steps: [
      ...openMove("travel"),
      { do: "click", target: item("column:done") },
      { do: "wait", target: `${lane("done")} ${card("travel")}` },
      { do: "awaitFocus", target: move("travel") },
      { do: "wait", target: `${STATUS}:not(:empty)` },
    ],
  }),
  board({
    // "Move to Done" chosen from the keyboard: End, then Enter.
    name: "card moved from the keyboard",
    props: HELD,
    steps: [
      ...openMove("venue"),
      { do: "press", key: "End" },
      { do: "wait", target: `${item("column:done")}[data-highlighted]` },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${lane("done")} ${card("venue")}` },
      { do: "awaitFocus", target: move("venue") },
      { do: "wait", target: `${STATUS}:not(:empty)` },
    ],
  }),
  board({
    // Nobody applies the move: the board is drawn as it was, and nothing is announced.
    name: "card moved with no caller listening",
    props: propsOf(KANBAN_BOARD_CASES, "default"),
    steps: [
      ...openMove("venue"),
      { do: "click", target: item("column:done") },
      { do: "awaitHidden", target: part("menu", "content") },
      { do: "awaitFocus", target: move("venue") },
    ],
  }),
  board({
    name: "rtl: card moved to another column",
    dir: "rtl",
    props: HELD,
    steps: [
      ...openMove("venue"),
      { do: "click", target: item("column:doing") },
      { do: "wait", target: `${lane("doing")} ${card("venue")}` },
      { do: "awaitFocus", target: move("venue") },
      { do: "wait", target: `${STATUS}:not(:empty)` },
    ],
  }),
  board({
    name: "rtl: Move menu opened",
    dir: "rtl",
    props: HELD,
    steps: openMove("venue"),
    regions: [part("menu", "positioner"), "#mount"],
  }),
];

export default scenarios;
