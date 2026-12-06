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
  | { do: "click"; target: string }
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
  | { do: "drag"; target: string; dy: number };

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

/** Shared by every scenario that renders a Select. Checked, like the SSR gate's. */
export const HIDDEN_SELECT_TEXT: ParityTextAllowance = {
  selector: "select option",
  reason:
    "Ark Vue's HiddenSelect renders an option's text as \"Apple > \". The element " +
    "is aria-hidden and visually hidden, and exists only so the value is " +
    "submitted with a form. Same allowance as the SSR gate's.",
};

/**
 * The one thing the field family cannot compare across all four libraries.
 *
 * Ark React folds a field's error text into `aria-describedby`; Ark Svelte and
 * Ark Vue name it with `aria-errormessage` and leave `aria-describedby` to the
 * helper text alone. The difference is upstream, not in any port: `@ark-ui/react`,
 * `@ark-ui/svelte` and `@ark-ui/vue` release independently, and their Field
 * machines disagree on this one attribute.
 *
 * It *is* version drift, and the Ark version numbers actively mislead about it.
 * The Field machine lives in zag, not in the Ark wrapper, and the two version
 * lines do not track each other:
 *
 *     @ark-ui/react  5.37.2  ->  @zag-js  1.41.2
 *     @ark-ui/svelte 5.24.0  ->  @zag-js  1.43.3
 *     @ark-ui/vue    5.39.0  ->  @zag-js  1.43.3
 *
 * By wrapper, Svelte looks thirteen minors behind React and the split makes no
 * sense. By machine, Svelte and Vue are both ahead of it and agree — which is
 * exactly what a progression looks like. Check the zag version before concluding
 * anything about which side is newer; "Svelte trails" is true of the wrapper and
 * false of the behaviour.
 *
 * So React gets `aria-errormessage` when its Ark bumps zag, and there is nothing
 * to do in any port. Worth knowing when it lands: ARIA 1.2 added the attribute
 * but screen-reader support for it is still patchier than for
 * `aria-describedby`, so the upgrade is not unambiguously an improvement for
 * real users.
 *
 * It is browser-only, which is why nothing has seen it before: on the server
 * none of the three has found the error element yet and all three emit the same
 * `aria-describedby`. The SSR gate therefore still compares Svelte and Vue for
 * exactly these cases — what is skipped here is a second, weaker run of them,
 * not the coverage.
 */
const ERROR_TEXT_SKEW =
  "Ark React folds the error text into aria-describedby; Ark Svelte and Ark Vue " +
  "use aria-errormessage. The Field machines have drifted apart upstream — no " +
  "port did this — and the SSR gate still compares all three for this same " +
  "case, where the difference does not arise.";

export const ARK_ERROR_TEXT_SKEW = [
  { framework: "svelte", reason: ERROR_TEXT_SKEW },
  { framework: "vue", reason: ERROR_TEXT_SKEW },
];

/** Open by clicking the trigger, and wait until the content says it is open. */
export const openViaTrigger = (scope: string): Step[] => [
  { do: "click", target: part(scope, "trigger") },
  { do: "wait", target: `${part(scope, "content")}[data-state="open"]` },
];
