import { part, CLICKED, staticScenarios, type BrowserScenario } from "./scenario.js";
import { TODO_LIST_CASES } from "../fixtures/blockTodoList.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * TodoList in the browser: its cases as rendered, and what only a change shows.
 *
 * The fixture plays the caller (`held`, see blockTodoList.ts): it applies each
 * change and sets the status line's text, which is how a scenario knows the
 * block reported it. Every change waits on focus as well, since the block
 * moves it in an effect (React) or a tick later (the ports).
 *
 * ── Focus after a change ────────────────────────────────────────────────────
 *
 * A removed task hands focus to the next task's remove button, to the one
 * before when the last went, and to the empty state when none are left; so
 * does Clear completed. A task ticked out of a filter that hides it does the
 * same. An add clears the field and keeps focus in it.
 *
 * ── Ticking ─────────────────────────────────────────────────────────────────
 *
 * The Checkbox is clicked on its label and waited on with `CLICKED`, not on
 * `checked` alone (see scenario.ts), and the SegmentedControl the same way.
 */
const task = (id: string) => `[data-todo-id="${id}"]`;
const box = (id: string) => `${task(id)} ${part("checkbox", "root")}`;
const remove = (id: string) => `${task(id)} .block-todo-list__remove`;
const segment = (value: string) => `${part("segment-group", "item")}[id$=":radio:${value}"]`;
const FIELD = ".block-todo-list__add input";
const SUBMIT = '.block-todo-list__add button[type="submit"]';
const CLEAR = ".block-todo-list__clear";
const EMPTY = ".block-todo-list__empty";
const STATUS = ".block-todo-list__status";
/**
 * Every change the fixture reports (a tick, a remove, an add, a clear) waits
 * for the status line. React fills it in an effect, one render after the
 * change itself, so a scenario that waits only for the change can capture
 * React's line still empty while the other three have the text.
 */
const ANNOUNCED = `${STATUS}:not(:empty)`;
const HELD = propsOf(TODO_LIST_CASES, "held");

const list = (
  scenario: Omit<BrowserScenario, "component" | "regions"> & { regions?: string[] },
): BrowserScenario => ({ component: "TodoList", regions: ["#mount"], ...scenario });

const scenarios: BrowserScenario[] = [
  ...staticScenarios("TodoList", TODO_LIST_CASES),
  ...staticScenarios("TodoList", [
    { name: "rtl: default", props: propsOf(TODO_LIST_CASES, "default") },
    { name: "rtl: everything", props: propsOf(TODO_LIST_CASES, "everything") },
    { name: "rtl: empty", props: propsOf(TODO_LIST_CASES, "empty") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  list({
    name: "task ticked: struck through, announced",
    props: HELD,
    steps: [
      { do: "click", target: `${task("room")} label.checkbox` },
      { do: "wait", target: `${box("room")}${CLICKED}` },
      { do: "wait", target: `${task("room")}[data-completed]` },
      { do: "wait", target: ANNOUNCED },
    ],
  }),
  list({
    name: "task unticked",
    props: HELD,
    steps: [
      { do: "click", target: `${task("agenda")} label.checkbox` },
      { do: "wait", target: `${task("agenda")}:not([data-completed])` },
      { do: "wait", target: `${box("agenda")}[data-state="unchecked"][data-hover]` },
      { do: "wait", target: ANNOUNCED },
    ],
  }),
  list({
    name: "filter: Active",
    props: HELD,
    steps: [
      { do: "click", target: segment("active") },
      { do: "wait", target: `${segment("active")}${CLICKED}` },
      { do: "awaitHidden", target: task("agenda") },
      { do: "awaitFocus", target: part("segment-group", "item") },
    ],
  }),
  list({
    // Nothing done is left: the filtered empty state.
    name: "filter: Done, then everything cleared",
    props: HELD,
    steps: [
      { do: "click", target: segment("completed") },
      { do: "wait", target: `${segment("completed")}${CLICKED}` },
      { do: "awaitHidden", target: task("room") },
      { do: "click", target: CLEAR },
      { do: "awaitHidden", target: task("agenda") },
      { do: "wait", target: EMPTY },
      { do: "awaitFocus", target: EMPTY },
    ],
  }),
  list({
    // Ticked under Active, the task leaves the view: focus goes to the next one.
    name: "task ticked out of the Active filter: focus moves on",
    props: HELD,
    steps: [
      { do: "click", target: segment("active") },
      { do: "wait", target: `${segment("active")}${CLICKED}` },
      { do: "awaitHidden", target: task("agenda") },
      { do: "click", target: `${task("room")} label.checkbox` },
      { do: "awaitHidden", target: task("room") },
      { do: "awaitFocus", target: remove("invites") },
      { do: "wait", target: ANNOUNCED },
    ],
  }),
  list({
    name: "task removed: focus on the next task's remove button",
    props: HELD,
    steps: [
      { do: "click", target: remove("room") },
      { do: "awaitHidden", target: task("room") },
      { do: "awaitFocus", target: remove("invites") },
      { do: "wait", target: ANNOUNCED },
    ],
  }),
  list({
    // The task after it is disabled, with nothing to focus: focus goes to the one before.
    name: "task before a disabled one removed: focus skips the disabled task",
    props: HELD,
    steps: [
      { do: "click", target: remove("invites") },
      { do: "awaitHidden", target: task("invites") },
      { do: "awaitFocus", target: remove("room") },
      { do: "wait", target: ANNOUNCED },
    ],
  }),
  list({
    // Two done tasks go; focus lands on the first task left after them.
    name: "completed cleared",
    props: HELD,
    steps: [
      { do: "click", target: CLEAR },
      { do: "awaitHidden", target: task("agenda") },
      { do: "awaitHidden", target: task("lunch") },
      { do: "awaitFocus", target: remove("room") },
      { do: "awaitHidden", target: CLEAR },
      { do: "wait", target: ANNOUNCED },
    ],
  }),
  list({
    name: "task added: the field clears and keeps focus",
    props: HELD,
    steps: [
      { do: "focus", target: FIELD },
      { do: "awaitFocus", target: FIELD },
      { do: "press", key: "a" },
      { do: "press", key: "b" },
      { do: "press", key: "Enter" },
      { do: "wait", target: task("new-4") },
      { do: "awaitFocus", target: FIELD },
      { do: "wait", target: ANNOUNCED },
    ],
  }),
  list({
    // Spaces only: nothing is added, and the field keeps them.
    name: "blank task refused",
    props: HELD,
    steps: [
      { do: "focus", target: FIELD },
      { do: "awaitFocus", target: FIELD },
      { do: "press", key: " " },
      { do: "click", target: SUBMIT },
      { do: "awaitFocus", target: FIELD },
    ],
  }),
  list({
    name: "rtl: task removed",
    dir: "rtl",
    props: HELD,
    steps: [
      { do: "click", target: remove("room") },
      { do: "awaitHidden", target: task("room") },
      { do: "awaitFocus", target: remove("invites") },
      { do: "wait", target: ANNOUNCED },
    ],
  }),
  list({
    name: "rtl: filter: Active",
    dir: "rtl",
    props: HELD,
    steps: [
      { do: "click", target: segment("active") },
      { do: "wait", target: `${segment("active")}${CLICKED}` },
      { do: "awaitHidden", target: task("agenda") },
    ],
  }),
];

export default scenarios;
