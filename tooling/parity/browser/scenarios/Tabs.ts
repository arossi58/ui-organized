import { part, staticScenarios, type BrowserScenario } from "./scenario.js";

const TABS = [
  { value: "one", label: "One", content: "First" },
  { value: "two", label: "Two", content: "Second" },
  { value: "three", label: "Three", content: "Third", disabled: true },
];

/**
 * Nine tabs, the eighth selected: a row a desktop fits and a phone does not.
 * At this gate's 1280px the list fits and the scroll buttons stay hidden;
 * `parity.browser.spec.ts` mounts the same scenario at 320px, where it scrolls.
 */
export const MANY_TABS = Array.from({ length: 9 }, (_, i) => ({
  value: `t${i + 1}`,
  label: `Tab number ${i + 1}`,
  content: `Panel ${i + 1}`,
}));

const trigger = (value: string) => `${part("tabs", "trigger")}[data-value="${value}"]`;

/**
 * The panel belonging to a tab, found through the trigger it names.
 *
 * A panel carries no `data-value` of its own, and its id is a different literal
 * in every library — but `aria-labelledby` always ends in the trigger's value,
 * which is exactly the reference the SSR gate normalises. So this selects the
 * same element on all four sides without knowing any of their id schemes.
 */
const panelOf = (value: string) =>
  `${part("tabs", "content")}[aria-labelledby$="trigger-${value}"]`;

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Tabs", [
    /**
     * The state a tab strip is in before anyone touches it, and the one most
     * likely to be got wrong: the *selected* trigger already carries
     * `data-focus` — Zag seeds its focused value from the selection — while
     * the root and the list carry none, because focus is not actually in
     * there. A port that treated `data-focus` as "has DOM focus" reports
     * nothing here and looks correct until a keyboard arrives.
     */
    { name: "default", props: { tabs: TABS } },
    { name: "second selected", props: { tabs: TABS, defaultValue: "two" } },
    { name: "vertical", props: { tabs: TABS, orientation: "vertical" } },
    { name: "small", props: { tabs: TABS, size: "small" } },
    { name: "variant/pill", props: { tabs: TABS, variant: "pill" } },
    { name: "variant/bordered", props: { tabs: TABS, variant: "bordered" } },
    {
      name: "counts",
      props: {
        variant: "pill",
        tabs: [
          { value: "inbox", label: "Inbox", content: "Mail", count: 12 },
          { value: "sent", label: "Sent", content: "Sent mail", count: 0 },
          { value: "drafts", label: "Drafts", content: "Drafts" },
        ],
      },
    },
    // Wide enough to fit: the header carries no `data-overflowing` and both
    // scroll buttons are `hidden`, in all four.
    { name: "many tabs", props: { tabs: MANY_TABS, defaultValue: "t8" } },
    // Numeric values are coerced at the Zag boundary in every library, and the
    // ids built out of them have to come out the same on all four.
    {
      name: "numeric values",
      props: {
        tabs: [
          { value: 1, label: "One", content: "First" },
          { value: 2, label: "Two", content: "Second" },
        ],
      },
    },
  ]),
  {
    component: "Tabs",
    name: "second tab clicked",
    props: { tabs: TABS },
    /**
     * A click moves three things at once: the selection, the focused tab, and
     * the `data-focus` on the root and list that only exists once focus is
     * really inside the strip. Waiting on `[data-selected]` rather than on the
     * panel's `data-state` because the trigger is what the click moves first.
     */
    steps: [
      { do: "click", target: trigger("two") },
      { do: "wait", target: `${trigger("two")}[data-selected]` },
      // The trigger flips first. Ark Vue re-hides the panel that *lost* the
      // selection a tick later, so a capture taken on the trigger alone catches
      // it with two visible panels — a difference that is about to disappear
      // rather than one that is real.
      { do: "wait", target: `${panelOf("one")}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "Tabs",
    name: "arrow wraps past the disabled tab",
    props: { tabs: TABS, defaultValue: "two" },
    /**
     * Zag's tabs activate on focus, so ArrowRight from the second tab has to
     * skip the disabled third and wrap to the first — selecting it on the way.
     * Three separate rules in one keypress, and each of them is silent when it
     * is wrong: landing on the disabled tab merely looks like nothing happened.
     *
     * The focus wait is the precondition the keypress needs. Clicking focuses
     * the trigger in every browser, but the libraries commit that state at
     * different moments; a keypress sent before it lands goes to `document.body`.
     */
    steps: [
      { do: "click", target: trigger("two") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${trigger("one")}[data-selected]` },
      // See "second tab clicked": the losing panel is the last thing to settle.
      { do: "wait", target: `${panelOf("two")}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    /**
     * Under rtl the strip reads right to left, so ArrowLeft is the next tab.
     * Three enabled tabs and a start in the middle, because with two (or with
     * the disabled third) wrapping makes left and right land on the same tab.
     */
    component: "Tabs",
    name: "rtl: ArrowLeft selects the next tab",
    dir: "rtl",
    props: {
      tabs: TABS.map(({ value, label, content }) => ({ value, label, content })),
      defaultValue: "two",
    },
    steps: [
      { do: "click", target: trigger("two") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: `${trigger("three")}[data-selected]` },
      { do: "wait", target: `${panelOf("two")}[hidden]` },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
