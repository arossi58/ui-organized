import { CLICKED, part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import {
  COOKIE_CONSENT_BROWSER_CASES,
  COOKIE_CONSENT_CASES,
} from "../fixtures/blockCookieConsent.js";

/**
 * CookieConsent in the browser: its banner as rendered, the preferences
 * dialog its customize button opens, the `dialog` variant, which only exists
 * once mounted, and each of the three saves, which close the block.
 *
 * ── The banner's preferences ────────────────────────────────────────────────
 *
 * Customize (`.block-cookie-consent__more`) opens a modal Dialog, portalled
 * to the body and rendered only while open, with a Switch per category.
 * Closing it without saving leaves the banner, focus on the customize button;
 * the block puts it there itself (blocks-core's `returnGalleryFocus`), since
 * a Dialog opened without a trigger of its own has nowhere to return focus to
 * in Safari. The scenarios end on that button, so a port that left focus to
 * the Dialog alone would still have to land there.
 *
 * ── The dialog variant ──────────────────────────────────────────────────────
 *
 * A modal Dialog from the start, with no close button, that Escape does not
 * close. Its cases wait for the dialog to open, take focus and hide the page
 * behind it before they are compared, as Dialog.ts does.
 *
 * Steps wait on focus before every keypress (zag listens for Escape a frame
 * after opening; see Dialog.ts), and a flipped switch waits on `CLICKED`.
 */
const popup = ".block-cookie-consent__dialog";
const preferences = ".block-cookie-consent__preferences";
const customize = "#mount .block-cookie-consent__more";
const choice = (n: 1 | 2) => `.block-cookie-consent__choices > button:nth-child(${n})`;
/** Category `n`'s switch, counted from 1. */
const toggle = (n: number) =>
  `.block-cookie-consent__category:nth-child(${n}) > ${part("switch", "root")}`;

const OPEN_REGIONS = [part("dialog", "backdrop"), part("dialog", "positioner"), "#mount"];

/** A dialog is open, has focus inside it, and has hidden the page behind it. */
const opened = (target: string): Step[] => [
  { do: "wait", target: `${target}[data-state="open"]` },
  { do: "awaitFocus", target },
  { do: "wait", target: '#mount[aria-hidden="true"]' },
];

/**
 * A dialog that is open from the start takes focus before anyone has touched
 * the page, and the libraries disagree on whether that focus shows a ring:
 * Angular asks the browser (`:focus-visible`, which says yes), and Ark tracks
 * the last input itself (none yet, so no). One key settles it the same way in
 * all four, which is also the state a keyboard user sees.
 */
const KEYBOARD: Step[] = [
  { do: "press", key: "Shift" },
  { do: "wait", target: `${popup} [data-focus-visible]` },
];

const openPreferences: Step[] = [{ do: "click", target: customize }, ...opened(preferences)];

const flip = (n: number): Step[] => [
  { do: "click", target: toggle(n) },
  { do: "wait", target: `${toggle(n)}${CLICKED}` },
];

const isDialog = (props: Record<string, unknown>) =>
  props.variant === "dialog" && props.defaultOpen !== false;

const DEFAULT = propsOf(COOKIE_CONSENT_CASES, "default");
const DIALOG = propsOf(COOKIE_CONSENT_BROWSER_CASES, "dialog");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("CookieConsent", COOKIE_CONSENT_CASES),
  ...staticScenarios("CookieConsent", COOKIE_CONSENT_BROWSER_CASES).map((scenario) =>
    isDialog(scenario.props ?? {})
      ? { ...scenario, steps: [...opened(popup), ...KEYBOARD], regions: OPEN_REGIONS }
      : scenario,
  ),
  {
    component: "CookieConsent",
    name: "preferences: opened by customize",
    props: DEFAULT,
    steps: openPreferences,
    regions: OPEN_REGIONS,
  },
  {
    // A required category is on whatever `defaultConsent` says, and the rest
    // start as it says.
    component: "CookieConsent",
    name: "preferences: opened on defaultConsent",
    props: propsOf(COOKIE_CONSENT_CASES, "defaultConsent"),
    steps: openPreferences,
    regions: OPEN_REGIONS,
  },
  {
    component: "CookieConsent",
    name: "preferences: a switch flipped",
    props: DEFAULT,
    steps: [...openPreferences, ...flip(2)],
    regions: OPEN_REGIONS,
  },
  {
    component: "CookieConsent",
    name: "preferences: Escape returns to the banner, focus on customize",
    props: DEFAULT,
    steps: [
      ...openPreferences,
      { do: "press", key: "Escape" },
      { do: "awaitHidden", target: preferences },
      { do: "awaitFocus", target: customize },
    ],
    regions: ["#mount"],
  },
  {
    component: "CookieConsent",
    name: "preferences: its close button returns to the banner, focus on customize",
    props: DEFAULT,
    steps: [
      ...openPreferences,
      { do: "click", target: `${preferences} ${part("dialog", "close-trigger")}` },
      { do: "awaitHidden", target: preferences },
      { do: "awaitFocus", target: customize },
    ],
    regions: ["#mount"],
  },
  {
    // Closed without saving and opened again: the switches are as they were left.
    component: "CookieConsent",
    name: "preferences: reopened, a flipped switch is kept",
    props: DEFAULT,
    steps: [
      ...openPreferences,
      ...flip(3),
      { do: "press", key: "Escape" },
      { do: "awaitHidden", target: preferences },
      { do: "awaitFocus", target: customize },
      ...openPreferences,
    ],
    regions: OPEN_REGIONS,
  },
  {
    component: "CookieConsent",
    name: "preferences: saved, the block closes",
    props: DEFAULT,
    steps: [
      ...openPreferences,
      ...flip(2),
      { do: "click", target: `${preferences} .block-cookie-consent__actions > button` },
      { do: "awaitHidden", target: preferences },
      { do: "awaitHidden", target: ".block-cookie-consent" },
    ],
    regions: ["#mount"],
  },
  {
    component: "CookieConsent",
    name: "rejected, the block closes",
    props: DEFAULT,
    steps: [
      { do: "click", target: choice(1) },
      { do: "awaitHidden", target: ".block-cookie-consent" },
    ],
    regions: ["#mount"],
  },
  {
    component: "CookieConsent",
    name: "accepted, the block closes",
    props: DEFAULT,
    steps: [
      { do: "click", target: choice(2) },
      { do: "awaitHidden", target: ".block-cookie-consent" },
    ],
    regions: ["#mount"],
  },
  {
    component: "CookieConsent",
    name: "dialog: a switch flipped",
    props: DIALOG,
    steps: [...opened(popup), ...flip(3)],
    regions: OPEN_REGIONS,
  },
  {
    /**
     * Escape asks the Dialog to close and nothing answers. Tab then moves
     * focus on inside the dialog, which it could not do in one that had
     * closed: a port whose dialog went away fails on the focus it waits for.
     */
    component: "CookieConsent",
    name: "dialog: Escape does not close it",
    props: DIALOG,
    steps: [
      ...opened(popup),
      { do: "press", key: "Escape" },
      { do: "press", key: "Tab" },
      { do: "awaitFocus", target: popup },
      { do: "wait", target: `${popup}[data-state="open"]` },
    ],
    regions: OPEN_REGIONS,
  },
  {
    component: "CookieConsent",
    name: "dialog: saved, the block closes",
    props: DIALOG,
    steps: [
      ...opened(popup),
      ...flip(2),
      { do: "click", target: `${popup} .block-cookie-consent__more` },
      { do: "awaitHidden", target: popup },
    ],
    regions: ["#mount"],
  },
  {
    component: "CookieConsent",
    name: "dialog: accepted, the block closes",
    props: DIALOG,
    steps: [
      ...opened(popup),
      { do: "click", target: `${popup} ${choice(2)}` },
      { do: "awaitHidden", target: popup },
    ],
    regions: ["#mount"],
  },
  {
    // The banner has a side: its text at the start, its buttons at the end.
    component: "CookieConsent",
    name: "rtl: title",
    dir: "rtl",
    props: propsOf(COOKIE_CONSENT_CASES, "title"),
    steps: [],
    regions: ["#mount"],
  },
  {
    component: "CookieConsent",
    name: "rtl: preferences opened by customize",
    dir: "rtl",
    props: DEFAULT,
    steps: openPreferences,
    regions: OPEN_REGIONS,
  },
  {
    component: "CookieConsent",
    name: "rtl: dialog",
    dir: "rtl",
    props: DIALOG,
    steps: opened(popup),
    regions: OPEN_REGIONS,
  },
];

export default scenarios;
