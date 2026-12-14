import {
  openViaTrigger,
  part,
  staticScenarios,
  type BrowserScenario,
  type Step,
} from "./scenario.js";
import { HEADER_NAV_CASES } from "../fixtures/blockInteractive.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * The bar is the library's NavigationMenu where it has room; where it hasn't,
 * a menu button opens a Sheet (Ark's dialog) holding the same links, with the
 * groups as an Accordion. Which one shows is CSS alone, a container query on
 * the block's column, so a case is narrow by its `width: "sm"` (a 40rem
 * column, short of `md`) rather than by the page's size. The markup is the
 * same at every width.
 *
 * The sheet's scenarios follow Sheet.ts: a modal sheet marks the page behind
 * it `aria-hidden`, which is what "open" waits on, and its backdrop and
 * positioner are compared beside `#mount`. Escape waits for focus inside the
 * sheet first, and for focus back on the menu button and the sheet hidden
 * after, for the reasons Sheet.ts gives. The sheet's open state is the
 * block's own (it controls the Sheet), so a port that leaves it to the Sheet
 * opens fine and fails to close.
 *
 * The bar's scenario follows NavigationMenu.ts, with one thing it can't copy:
 * HeaderNav sets no `openDelay`, so the click that opens a panel also starts
 * zag's 200ms hover timer on the trigger it moved the pointer to. After one
 * click that is harmless, as NavigationMenu.ts explains: the timer opens the
 * panel the click already opened. No scenario here clicks a trigger twice.
 *
 * No scenario follows a link, in the bar, a panel or the sheet: the harness
 * page would navigate. Following one closes the sheet after the link's own
 * handlers, which in Angular means the block hears the click after the
 * link's own `(click)` has run (BLOCKS.md, "Port rules"); the ports' unit
 * tests cover it.
 */
const TRIGGER = part("navigation-menu", "trigger");
const PANEL = part("navigation-menu", "content");
const SHEET = part("dialog", "content");
const GROUP = `${SHEET} ${part("accordion", "item-trigger")}`;
const GROUP_PANEL = `${SHEET} ${part("accordion", "item-content")}`;

/** Sheet.ts's "open": the page behind a modal sheet is hidden from assistive tech. */
const sheetOpened: Step[] = [
  ...openViaTrigger("dialog"),
  { do: "wait", target: '#mount[aria-hidden="true"]' },
];
const SHEET_REGIONS = [part("dialog", "backdrop"), part("dialog", "positioner"), "#mount"];

const NARROW = propsOf(HEADER_NAV_CASES, "width/sm");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("HeaderNav", HEADER_NAV_CASES).map((scenario) =>
    // Open from the mount: compared once the sheet is, as "menu sheet opened" is.
    scenario.props?.defaultOpen
      ? {
          ...scenario,
          steps: [
            { do: "wait", target: `${SHEET}[data-state="open"]` },
            { do: "wait", target: '#mount[aria-hidden="true"]' },
          ] satisfies Step[],
          regions: SHEET_REGIONS,
        }
      : scenario,
  ),
  {
    component: "HeaderNav",
    name: "a panel opened at a wide width",
    props: propsOf(HEADER_NAV_CASES, "default"),
    /**
     * Opened from the keyboard, not with a click. HeaderNav doesn't expose
     * NavigationMenu's `openDelay`, so this can't push zag's hover timer out the
     * way NavigationMenu's click scenarios do, and a click is a pointerenter
     * first. On a loaded CI runner the hover timer opened the panel before the
     * click landed, and the click then closed it: Svelte failed this in three
     * PRs' runs and never locally. Enter on the trigger runs the same toggle
     * with no pointer involved, so the panel compared is the same.
     */
    steps: [
      { do: "focus", target: TRIGGER },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${PANEL}[data-state="open"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "HeaderNav",
    // The links in the sheet, the groups as an accordion and the actions at
    // its foot; the bar's own nav and actions are folded away.
    name: "menu sheet opened at a narrow width",
    props: NARROW,
    steps: sheetOpened,
    regions: SHEET_REGIONS,
  },
  {
    component: "HeaderNav",
    /**
     * A group's accordion section opened in the sheet, waited on as
     * Accordion.ts waits: the trigger, then the panel shown. Its trigger is a
     * button, not a link, so the sheet stays open.
     */
    name: "a group expanded in the menu sheet",
    props: NARROW,
    steps: [
      ...sheetOpened,
      { do: "click", target: GROUP },
      { do: "wait", target: `${GROUP}[data-state="open"]` },
      { do: "wait", target: `${GROUP_PANEL}:not([hidden])` },
    ],
    regions: SHEET_REGIONS,
  },
  {
    component: "HeaderNav",
    // Sheet.ts's "dismissed with Escape", step for step.
    name: "menu sheet dismissed with Escape",
    props: NARROW,
    steps: [
      ...openViaTrigger("dialog"),
      { do: "awaitFocus", target: SHEET },
      { do: "press", key: "Escape" },
      { do: "awaitFocus", target: part("dialog", "trigger") },
      { do: "awaitHidden", target: SHEET },
    ],
    regions: ["#mount"],
    visibilityMatches: [SHEET],
  },
  {
    /**
     * NavigationMenu.ts's rtl scenario, through the block: under rtl the bar
     * reads right to left, so ArrowLeft moves from the first trigger to the
     * next. The brand is not focusable, so Tab lands on the first trigger.
     */
    component: "HeaderNav",
    name: "rtl: ArrowLeft moves along the bar",
    dir: "rtl",
    props: propsOf(HEADER_NAV_CASES, "default"),
    steps: [
      { do: "press", key: "Tab" },
      { do: "awaitFocus", target: TRIGGER },
      { do: "press", key: "ArrowLeft" },
      { do: "awaitFocus", target: `${TRIGGER}[data-value="item-1"]` },
    ],
    regions: ["#mount"],
  },
  {
    // The sheet comes from the end, which under rtl is the left. The markup
    // doesn't change; where it lands does.
    component: "HeaderNav",
    name: "rtl: menu sheet opened at a narrow width",
    dir: "rtl",
    props: NARROW,
    steps: sheetOpened,
    regions: SHEET_REGIONS,
  },
];

export default scenarios;
