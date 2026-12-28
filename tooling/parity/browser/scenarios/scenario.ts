import type { ParityAllowance, ParityTextAllowance } from "../../src/cases/spec.js";

/**
 * The shape of a scenario module, and the handful of helpers every one of them
 * uses.
 *
 * Split out from the modules themselves so that adding a component means adding
 * one file and touching nothing shared — see `index.ts` for how they are
 * collected.
 */

/**
 * The half of the contract static rendering cannot see.
 *
 * Three things are invisible to the SSR gate, and between them they cover the
 * components most likely to break:
 *
 *  - **Portalled content.** Ark React renders a portal inline on the server,
 *    Ark Svelte renders nothing, and Vue teleports — so a closed Popover's
 *    markup is three different things, none of them what a user gets. The SSR
 *    gate therefore compares triggers only, and every popup, listbox, menu and
 *    dialog surface in the library goes unchecked.
 *  - **Interactive state.** `[data-state="open"]`, `[data-highlighted]`,
 *    `[data-focus]` — the attributes most of the stylesheet actually selects on
 *    — exist only after something has been clicked.
 *  - **Toasts.** Nothing renders until one is created.
 *
 * A step list rather than per-framework driving code, because the point is that
 * all three get *the same* interaction. A helper that clicks "the trigger" in
 * each library would be three implementations of the thing under test.
 */
export type Step =
  /**
   * `force` clicks what Playwright would refuse to: an `aria-disabled` element,
   * which a user can still press. What the step then compares is what the
   * press did, which for a step that can't be reached is nothing.
   */
  | { do: "click"; target: string; force?: true }
  | { do: "hover"; target: string }
  | { do: "press"; key: string }
  | { do: "wait"; target: string }
  /**
   * Put focus on an element, without clicking it.
   *
   * Clicking is not a substitute. A roving-tabindex grid is *one tab stop* whose
   * cursor moves with focus, and reaching it the way a keyboard user does — Tab
   * into the grid, then arrows — is the only way to exercise that. A click also
   * fires the row's own activation handler, so a cursor scenario driven by
   * clicking would be testing two things and reporting one.
   */
  | { do: "focus"; target: string }
  /**
   * Wait until focus is inside `target`.
   *
   * The precondition every keyboard step actually needs, and the one
   * `data-state="open"` does not give. Ark React moves focus into a menu in the
   * same tick it opens it; Ark Svelte and Ark Vue move it a tick later, so a
   * keypress sent the instant the state flips lands on `document.body` and is
   * lost. Without this the two libraries looked broken — and worse, the case
   * passed for a while by all three highlighting nothing.
   */
  | { do: "awaitFocus"; target: string }
  /**
   * Wait until `target` is no longer painted (absent, `hidden`, or zero-size).
   *
   * For an overlay with a closing animation. Ark keeps the popup displayed
   * until its exit `animationend`; a host that hides it synchronously (the
   * CDK-based Angular sheet) does not animate the close at all. Both end in
   * the same place, and a capture taken before the animation finishes would
   * compare one library mid-close with another already settled.
   */
  | { do: "awaitHidden"; target: string }
  /**
   * Press `target`'s centre with the mouse, move `dy` pixels down (negative is
   * up) in a dozen steps, hold, and let go.
   *
   * The hold is the point. A release still moving carries a fling, and how
   * much depends on how fast the machine ran the steps, so a drag that ends
   * short of a threshold could close on an idle laptop and spring back on a
   * loaded CI runner. Holding before the release leaves nothing but the
   * distance to decide, which is the same in every library: only end states
   * are compared.
   */
  | { do: "drag"; target: string; dy: number }
  /**
   * Give the page a clipboard whose writes all succeed, or all fail the way a
   * page without clipboard permission sees them (`NotAllowedError`). Run it
   * before the step that copies.
   *
   * A headless page's own clipboard cannot be relied on either way: whether
   * `writeText` resolves depends on the browser's permission state and on
   * whether the page has focus, so the same click could copy on one machine
   * and be refused on the next.
   */
  | { do: "clipboard"; writes: "succeed" | "fail" }
  /**
   * Hand the component its props again, as deep copies (`structuredClone`),
   * without remounting it, and fail if that replaced a control or moved focus.
   *
   * What a refetch does, or a parent that builds its arrays anew on every
   * render: equal data in new objects. Every key survives, so every element
   * should, and focus with it. React and Svelte kept them, and Angular and Vue
   * blocks rebuilt their links and checkboxes and dropped focus on the page
   * (#269). Focus the target first; the capture after it is of the updated
   * component, so the DOM it is compared on is the copy's.
   */
  | { do: "copyProps" }
  /**
   * Hand the component `props` changed, without remounting it, then wait two
   * frames: what the page does to a mounted block, like a caller's `status`
   * moving on once its request is answered. Only a key the scenario's `props`
   * already holds is followed by every page (Svelte's live props are the
   * mount's keys), so give each one there first.
   */
  | { do: "setProps"; props: Record<string, unknown> }
  /**
   * Set `target`'s `scrollTop` to `top`, then wait two frames.
   *
   * For a virtualized list, whose window of rendered rows moves with the scroll
   * offset and with nothing else. Set rather than wheeled: a wheel scrolls by a
   * distance the platform picks, and it is the offset that decides which rows
   * render. Follow it with a `wait` on a row the new window must hold, since how
   * soon a library renders the new window after the scroll event is its own
   * business.
   */
  | { do: "scroll"; target: string; top: number };

export interface BrowserScenario {
  /** A key in BROWSER_SPECS. */
  component: string;
  name: string;
  props?: Record<string, unknown>;
  steps: Step[];
  /**
   * Subtrees to compare, each independently.
   *
   * Ids are numbered across the whole captured document before a region is
   * selected, so a region may reference an id outside itself — a trigger's
   * `aria-controls` still resolves to the portalled content it names.
   */
  regions: string[];
  /**
   * Selectors that must not be *visible* in any framework.
   *
   * `data-state="closed"` is not the same claim. A popup whose rule sets
   * `display` overrides the `hidden` attribute Ark puts on it and stays laid
   * out — and therefore stays in the accessibility tree — with a perfectly
   * correct closed state on it. Only the browser can tell the difference,
   * which is the whole reason this gate exists.
   */
  hidden?: string[];
  /**
   * Selectors whose visibility must merely *match React's*.
   *
   * The weaker claim, for where all three libraries agree and the shared
   * stylesheet is what is wrong. That is a finding about the design system
   * rather than about a port, and this gate is not the place to assert it —
   * but the three still have to agree, and a Svelte popup that stayed painted
   * where React's did not would still fail here.
   */
  visibilityMatches?: string[];
  /**
   * Attributes outside the contract that must have exactly this value in every
   * framework; `null` means the attribute must be absent.
   *
   * The contract compares `aria-*`, `data-*` and a few others, and React is
   * only the reference for those. An attribute such as an iframe's `allow` is
   * invisible to it, and four libraries that all wrote the wrong value would
   * agree. This names the right value instead.
   */
  attributes?: { selector: string; name: string; value: string | null }[];
  /**
   * Fail when any framework logs a console error or warning while mounting and
   * driving the scenario.
   *
   * A page error is always a failure. This is the stricter claim, for a
   * scenario whose failure only reaches the console: Angular reports a
   * template error through its `ErrorHandler`, which logs it rather than
   * throwing, and Chrome warns about an attribute it ignores.
   */
  cleanConsole?: boolean;
  exclude?: string;
  /**
   * Libraries this scenario does not apply to, with the reason.
   *
   * Not a suppression. An entry has to name one of exactly two things:
   *
   *  - **A real difference.** The directly-supplied icon, where React hands
   *    `Icon` a component that maps its own props and Angular hands it markup,
   *    so the two cannot render the same attributes by construction.
   *  - **A library that does not have the component yet.** The SSR gate says
   *    this by leaving `ParitySpec.svelte`/`.vue` unset; the browser gate has no
   *    such switch, because a scenario names a component rather than carrying
   *    its fixtures. `notYetIn` below is the spelling, and it exists so a
   *    component can land in React first — which every component does — without
   *    the gate going red for work nobody has started.
   *
   * What it must never mean is "this fails and we would rather it did not".
   */
  skip?: { framework: string; reason: string }[];
  stylesheets?: string[];
  allow?: ParityAllowance[];
  allowTextIn?: ParityTextAllowance[];
  /**
   * Run the scenario right to left: `<html dir="rtl">`, plus each library's
   * `DirectionProvider` (Angular reads the page's `dir` through the CDK). For
   * the keys whose meaning turns round, ArrowLeft moving forward, so the four
   * have to agree on what a press did and not only on how it looks.
   */
  dir?: "rtl";
}

/**
 * The blocks, which every library has (`@ui-organized/<framework>-blocks`).
 *
 * Named apart from the rest because the interaction gate holds them to one
 * more invariant than a component: handed equal props in new objects, a block
 * keeps every element it rendered (see the `copyProps` step).
 */
export const BLOCK_COMPONENTS: readonly string[] = [
  "Section",
  "Container",
  "Grid",
  "SplitSection",
  "Hero",
  "FeatureGrid",
  "Metrics",
  "CallToAction",
  "Prose",
  "Footer",
  "Pricing",
  "FAQ",
  "LogoCloud",
  "Testimonials",
  "ComparisonTable",
  "HeaderNav",
  "FeatureTabs",
  "Team",
  "Timeline",
  "Gallery",
  "Banner",
  "Awards",
  "Integrations",
  "Contact",
  "Locations",
  "Wizard",
  "CookieConsent",
  "StatusPage",
  "Reviews",
  "CollectionHeader",
  "DetailHeader",
  "BlogPosts",
  "Portfolio",
  "Careers",
  "Events",
  "Changelog",
  "LinkPage",
  "PageLoader",
  "ProductCard",
  "ProductGrid",
  "ProductHeader",
  "CategoryFilters",
  "Cart",
  "Checkout",
  "AuthForm",
  "SettingsSection",
  "BillingOverview",
  "ProfileHeader",
  "ResourcePage",
  "DashboardPanel",
  "ServiceStatus",
  "ActivityFeed",
  "OnboardingChecklist",
  "CommentThread",
  "TodoList",
  "ChatPanel",
  "KanbanBoard",
  "EventCalendar",
];

/**
 * A step a form scenario can take on top of the ordinary ones.
 *
 * `type` sends keys to whatever has focus, the way a person types; `fill`
 * replaces an input's text in one go, for the cases where typing letter by
 * letter is not the point. `submit` and `reset` press the form wrapper's own
 * buttons (see `wrapInForm` in `harness.ts`), so the browser runs its real
 * validation and its real reset, events included. `upload` hands a file input
 * files as the picker would.
 */
export type FormStep =
  | Step
  | { do: "type"; text: string }
  | { do: "fill"; target: string; text: string }
  | { do: "submit" }
  | { do: "reset" }
  | { do: "upload"; target: string; files: { name: string; type?: string; content?: string }[] };

/**
 * One thing to do to a component inside a real form, and what the form then holds.
 *
 * Exported from a component's scenario file as `forms`, beside its default
 * `BrowserScenario[]`, and collected by `scenarios/index.ts` into
 * `FORM_SCENARIOS`, so the same `QUALITY_COMPONENTS` filter narrows it.
 *
 * Every library's result is compared with React's, as the other specs do. That
 * alone cannot catch a mistake all four make the same way, and several form bugs
 * are exactly that (a value sent as its display text, say), so `expect` states
 * what the form must hold, and each library is checked against it on its own.
 */
export interface FormScenario {
  /** A key in BROWSER_SPECS, as in `BrowserScenario`. */
  component: string;
  name: string;
  props?: Record<string, unknown>;
  steps: FormStep[];
  expect?: FormExpectation;
  /** As in `BrowserScenario`: a library that cannot run this, and why. */
  skip?: { framework: string; reason: string }[];
}

export interface FormExpectation {
  /**
   * What `new FormData(form)` holds after the steps, every entry in order. A
   * file is written `file:<name>`.
   */
  entries?: [string, string][];
  /** `form.checkValidity()` after the steps. */
  valid?: boolean;
  /**
   * How many submits got past validation over all the steps. A `required`
   * control that is empty should keep this at 0.
   */
  submitted?: number;
  /**
   * Every control that fails validation should be one the browser can point at
   * with its message: rendered and not `type="hidden"`. A hidden input that is
   * invalid blocks the submit with nothing on screen saying why.
   */
  reportable?: boolean;
  /**
   * Where focus is after the steps, as the spec describes an element:
   * `tag[type=…][name=…][data-part=…]`, `body`, or `#parity-submit`. A submit the
   * browser blocks moves focus to the first invalid control, so this says
   * whether the person is taken to the field that needs them.
   */
  focus?: string;
  /**
   * What the person sees, checked against what is sent: the first match of
   * `selector` in the mount, by its `value` (inputs) or its text (anything), or
   * by `count`, how many elements in the mount match, for what has neither (the
   * stars a rating fills, the files a list shows, a signature's strokes).
   */
  shows?: { selector: string; value?: string; text?: string; count?: number }[];
}

/**
 * The components the Angular library implements so far.
 *
 * Angular is compared in the browser only — see `fixtures/angular/index.ts` —
 * so a scenario is the *only* way an Angular component gets compared at all.
 * That is why `Button` has browser scenarios even though the SSR gate already
 * covers it for the other three: duplicating a handful of cases is the price of
 * having the fourth library in the comparison.
 */
export const ANGULAR_COMPONENTS = new Set([
  "Accordion",
  "Alert",
  "AlertDialog",
  "AngleSlider",
  "Avatar",
  "AvatarGroup",
  "AvatarLabel",
  "Breadcrumb",
  "Button",
  "Card",
  "Carousel",
  "Checkbox",
  "Chip",
  "Clipboard",
  "Collapsible",
  "ColorPicker",
  "Combobox",
  "ComboboxAsync",
  "ContextMenu",
  "DateInput",
  "DataTable",
  "DatePicker",
  "DateRangeInput",
  "DateTimeInput",
  "Dialog",
  "Divider",
  "Editable",
  "EmptyState",
  "FeaturedIcon",
  "Field",
  "FieldError",
  "Fieldset",
  "Label",
  "FileUpload",
  "FloatingPanel",
  "HoverCard",
  "Icon",
  "ImageCropper",
  "Input",
  "Listbox",
  "Marquee",
  "Menu",
  "MenuOptions",
  "Menubar",
  "Meter",
  "Navigation",
  "NavSubItem",
  "NumberField",
  "Pagination",
  "PasswordInput",
  "PinInput",
  "Popover",
  "Progress",
  "QRCode",
  "RadioGroup",
  "RadioCardGroup",
  "CheckboxCardGroup",
  "VideoEmbed",
  "Calendar",
  "Attachment",
  "Kbd",
  "PageHeader",
  "SectionHeader",
  "SectionFooter",
  "DescriptionList",
  "Stat",
  "LineChart",
  "AreaChart",
  "BarChart",
  "DonutChart",
  "ScatterChart",
  "DotChart",
  "ComposedChart",
  "WaterfallChart",
  "FunnelChart",
  "CandlestickChart",
  "DistributionChart",
  "MapChart",
  "GaugeChart",
  "RadarChart",
  "RadialChart",
  "HistogramChart",
  "SankeyChart",
  "TreeChart",
  "NetworkChart",
  "GanttChart",
  "HeatmapChart",
  "WaffleChart",
  "TreemapChart",
  "SunburstChart",
  "MarimekkoChart",
  "Sparkline",
  "Item",
  "ItemGroup",
  "Message",
  "MessageGroup",
  "Bubble",
  "Marker",
  "MessageScroller",
  "PromptInput",
  "Trace",
  "CodeBlock",
  "Drawer",
  "NavigationMenu",
  "AppShell",
  "CommandMenu",
  "Range",
  "RatingGroup",
  "ScrollArea",
  "SearchInput",
  "SegmentedControl",
  "Select",
  "SelectInDialog",
  "Sheet",
  "SignaturePad",
  "Skeleton",
  "Spinner",
  "Splitter",
  "Steps",
  "Switch",
  "Tabs",
  "Tag",
  "TagGroup",
  "TagsInput",
  "TextArea",
  "Timer",
  "Toast",
  "Toggle",
  "Toolbar",
  "Tooltip",
  "Tour",
  "TreeView",
  // The blocks (@ui-organized/angular-blocks).
  ...BLOCK_COMPONENTS,
]);

export const FRUIT = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
  { value: "c", label: "Cherry", disabled: true },
];

/**
 * A component that renders once and does nothing, compared in every library.
 *
 * These duplicate cases the SSR gate already covers for React, Svelte and Vue,
 * and exist because Angular is compared in the browser only — without them the
 * fourth library would not be compared at all. Kept to the states that actually
 * vary rather than the SSR gate's full matrix.
 */
export function staticScenarios(
  component: string,
  cases: readonly {
    name: string;
    props?: Record<string, unknown>;
    skip?: { framework: string; reason: string }[];
  }[],
): BrowserScenario[] {
  return cases.map(({ name, props, skip }) => ({
    component,
    name,
    props: props ?? {},
    steps: [],
    regions: ["#mount"],
    ...(skip ? { skip } : {}),
  }));
}

export const part = (scope: string, name: string) => `[data-scope="${scope}"][data-part="${name}"]`;

/**
 * A callback prop a spec wants to see called: `{ onZoomChange: RECORD }`. The
 * harness swaps it for a function that appends what it was called with to
 * `window.__parityCalls[name]` (see `withRecorders` in harness.ts).
 */
export const RECORD = { $record: true } as const;

/**
 * Appended to the target of the `wait` after a pointer click on a control that
 * tracks hover: the end state is checked *and* hovered, because the pointer
 * stays where the click left it.
 *
 * Waiting on `checked` alone races React, the reference. zag keeps hover in
 * plain React state set from `pointermove`, which React 18 renders at
 * continuous priority, and Chromium dispatches the click's input events ahead
 * of that render. So the click's discrete update can paint first, and a capture
 * taken in the gap has React without `data-hover` where Svelte, Vue and
 * Angular have it. It surfaced in CI as RadioGroup's three ports all "gaining"
 * the attribute, on a PR that touched none of them.
 */
export const CLICKED = '[data-state="checked"][data-hover]';

/**
 * "These libraries do not ship this component yet."
 *
 * A `skip` entry per framework, with a reason that says so plainly rather than
 * dressing an absence up as a difference. Delete the framework from the call
 * when its package lands, and every scenario using it starts comparing — which
 * is the point: the switch is one word per library, in one place per component.
 */
export function notYetIn(
  component: string,
  ...frameworks: string[]
): { framework: string; reason: string }[] {
  return frameworks.map((framework) => ({
    framework,
    reason:
      `@ui-organized/${framework}-table does not exist yet, so there is no ${component} ` +
      `to compare. Not a difference and not a bug — remove this framework from the ` +
      `notYetIn() call when the package lands and the comparison starts on its own.`,
  }));
}

/** Open by clicking the trigger, and wait until the content says it is open. */
export const openViaTrigger = (scope: string): Step[] => [
  { do: "click", target: part(scope, "trigger") },
  { do: "wait", target: `${part(scope, "content")}[data-state="open"]` },
];
