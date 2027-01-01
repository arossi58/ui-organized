import { test, expect, type ConsoleMessage, type Page } from "@playwright/test";
import { IMAGE_CROPPER_WHEEL_REST_MS } from "@ui-organized/core/image-cropper";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { contractOf, hiddenFromAssistiveTech, type ElementContract } from "../src/contract.js";
import { SCENARIOS, inFilter, type BrowserScenario } from "./scenarios/index.js";
import candlestickScenarios from "./scenarios/CandlestickChart.js";
import colorPickerScenarios from "./scenarios/ColorPicker.js";
import comboboxScenarios from "./scenarios/Combobox.js";
import contextMenuScenarios from "./scenarios/ContextMenu.js";
import popoverScenarios from "./scenarios/Popover.js";
import accordionScenarios from "./scenarios/Accordion.js";
import calendarScenarios from "./scenarios/Calendar.js";
import floatingPanelScenarios from "./scenarios/FloatingPanel.js";
import marqueeScenarios from "./scenarios/Marquee.js";
import selectScenarios from "./scenarios/Select.js";
import pinInputScenarios from "./scenarios/PinInput.js";
import selectInDialogScenarios from "./scenarios/SelectInDialog.js";
import { FRUIT, RECORD, part, type Step } from "./scenarios/scenario.js";
import sheetScenarios from "./scenarios/Sheet.js";
import signaturePadScenarios from "./scenarios/SignaturePad.js";
import toastScenarios from "./scenarios/Toast.js";
import treemapScenarios from "./scenarios/TreemapChart.js";
import { FRAMEWORKS, comparedIn, mountScenario, renderedIn, type Framework } from "./mount.js";
import type { ParityWindow } from "./harness.js";

/**
 * The browser half of the parity gate.
 *
 * Same premise as the SSR half — same props in, same DOM contract out — with
 * the one difference that makes portalled and interactive state reachable: a
 * real document. React stays the reference; Svelte and Vue are each compared
 * against it rather than against each other, so a divergence names one culprit.
 *
 * Each scenario navigates all three pages *in the same test*, so a failure
 * reports the three captures side by side. The comparisons are soft, because
 * "Svelte drifted" and "Vue drifted" are different findings and reporting only
 * the first would hide the second.
 */

const require = createRequire(import.meta.url);
const CORE_SRC = join(
  dirname(require.resolve("@ui-organized/core/package.json")),
  "src/components",
);

function withoutAllowed(contract: ElementContract[], allowed: string[]): ElementContract[] {
  if (!allowed.length) return contract;
  return contract.map((el) => ({
    ...el,
    attributes: Object.fromEntries(
      Object.entries(el.attributes).filter(([name]) => !allowed.includes(name)),
    ),
  }));
}

/**
 * Errors raised on `window` that Playwright's listeners never hear.
 *
 * Chromium reports a ResizeObserver loop ("ResizeObserver loop completed with
 * undelivered notifications") only as an `error` event on `window`: not as a
 * `pageerror`, and not on the console. Error trackers record it, and Cypress
 * fails a test on it, so a library that raises one has a bug its users see.
 * Svelte's Tour raised six over a two-step tour, and nothing here noticed.
 *
 * Armed once per page, from the first script of every document it loads, so
 * each mount starts with an empty list.
 */
const recordingWindowErrors = new WeakSet<Page>();
async function recordWindowErrors(page: Page): Promise<void> {
  if (recordingWindowErrors.has(page)) return;
  recordingWindowErrors.add(page);
  await page.addInitScript(() => {
    const errors: string[] = [];
    (window as { __windowErrors?: string[] }).__windowErrors = errors;
    window.addEventListener("error", (event) => errors.push(event.message));
  });
}

function windowErrors(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as { __windowErrors?: string[] }).__windowErrors ?? []);
}

/**
 * Wait for every collapsible that has just opened to finish opening.
 *
 * zag's collapsible content (Accordion's panels, Collapsible's, TreeView's
 * branches) says `data-state="open"` only while it opens: a frame after it
 * shows, zag finds no enter animation and clears it, and the next render drops
 * the attribute. At rest an open panel has none, in all four libraries. A
 * scenario's own waits settle on the trigger, which keeps its state, so on a
 * slow runner the capture could land on either side of that render. CI caught
 * Svelte's Accordion panel mid-open against React's at rest, and React's
 * TreeView branch mid-open against Svelte's, once each.
 *
 * A content that is still opening is visible and says "open". Closed ones are
 * hidden, and closing ones say "closed", so neither is waited on.
 */
async function collapsiblesOpened(page: Page, framework: Framework): Promise<void> {
  try {
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll<HTMLElement>("[data-collapsible]")].every(
          (el) => el.hidden || el.getAttribute("data-state") !== "open",
        ),
      undefined,
      { timeout: 5_000 },
    );
  } catch (cause) {
    throw new Error(`${framework}: a collapsible never finished opening`, { cause });
  }
}

/**
 * Mount one scenario in one framework, drive its steps, and hand back the whole
 * document body.
 *
 * The body rather than a subtree, because ids are numbered in document order
 * and a portalled popup lives outside whatever subtree is being compared —
 * numbering a fragment would renumber the same element differently in two
 * libraries that agree. Regions are selected afterwards, from the numbered
 * whole.
 */
interface Capture {
  html: string;
  /** Whether each `visibilityMatches` selector was actually painted. */
  visible: Record<string, boolean>;
}

async function run(page: Page, framework: Framework, scenario: BrowserScenario): Promise<Capture> {
  const errors: Error[] = [];
  const onError = (error: Error) => errors.push(error);
  page.on("pageerror", onError);
  const logged: string[] = [];
  const onConsole = (message: ConsoleMessage) => {
    if (message.type() === "error" || message.type() === "warning")
      logged.push(`${message.type()}: ${message.text()}`);
  };
  page.on("console", onConsole);
  await recordWindowErrors(page);

  await mountScenario(page, framework, scenario);
  await collapsiblesOpened(page, framework);

  for (const { selector, name, value } of scenario.attributes ?? []) {
    const actual = await page
      .locator(selector)
      .first()
      .getAttribute(name, { timeout: 5_000 })
      .catch(() => `${selector} not found`);
    expect.soft(actual, `${framework}: ${selector} [${name}]`).toBe(value);
  }

  for (const selector of scenario.hidden ?? []) {
    await expect
      .soft(page.locator(selector).first(), `${framework}: ${selector} is still visible`)
      .toBeHidden();
  }

  const visible: Record<string, boolean> = {};
  for (const selector of scenario.visibilityMatches ?? []) {
    visible[selector] = await page.locator(selector).first().isVisible();
  }

  page.off("pageerror", onError);
  page.off("console", onConsole);
  expect(errors.map(String), `${framework} logged a page error`).toEqual([]);
  expect(await windowErrors(page), `${framework} raised an error on window`).toEqual([]);
  if (scenario.cleanConsole)
    expect.soft(logged, `${framework} logged to the console`).toEqual([]);

  const html = await page.evaluate(() => {
    /**
     * The body, with its top-level children in a canonical order: the mount
     * point first, then every portalled surface sorted by what it *is*.
     *
     * `contractOf` numbers ids in document order, and the three renderers do
     * not agree on the order they append portals to `document.body` — with a
     * Select open inside a Dialog, React's popup lands before the dialog
     * content that owns it and Svelte's after. Left alone that renumbers every
     * id downstream, and reports markup that is identical as different: the
     * same positioner came out `#3` on one side and `#12` on the other.
     *
     * Sorting discards one real property — among surfaces at the same z-index,
     * later in the DOM paints on top. That is not lost, because the stacking
     * rule is asserted directly further down, against computed z-index, which
     * is how the shared stylesheet actually expresses it.
     */
    const key = (el: Element) => {
      const scoped = el.matches("[data-scope]") ? el : el.querySelector("[data-scope]");
      return scoped
        ? `${scoped.getAttribute("data-scope")}/${scoped.getAttribute("data-part")}`
        : el.tagName.toLowerCase();
    };
    /**
     * Unovis's pattern library, which `@unovis/ts/styles/patterns` appends to
     * the body the moment it is imported: a zero-size `<svg>` of 24
     * `vis-pattern-*` masks and markers. Every page imports it, because every
     * page registers the chart fixtures, so it is never a difference — but it is
     * a portal-level child with no `data-scope`, so it sorts as `svg`, ahead of
     * any surface keyed after that. Its ids then number first, which only shows
     * where one library portals a surface that React renders in the mount:
     * Angular's toast region, in a CDK overlay, came out `#26` against React's
     * `#2`. It is a third party's, not a component's, so it is left out rather
     * than sorted.
     */
    const unovisDefs = (el: Element) =>
      el.tagName.toLowerCase() === "svg" &&
      !!el.querySelector(':scope > defs > [id^="vis-pattern-"]');
    const children = [...document.body.children].filter(
      (el) => el.tagName !== "SCRIPT" && !unovisDefs(el),
    );
    const mount = children.filter((el) => el.id === "mount");
    const portalled = children.filter((el) => el.id !== "mount");
    portalled.sort((a, b) => key(a).localeCompare(key(b)));
    /**
     * A textarea's text is what it shows: its live `value`, not its markup.
     *
     * React keeps a controlled textarea's `defaultValue`, and so its text
     * content, in step with the value; the other three set only the `value`
     * property, so their markup stays empty as the reader types. Serialised as
     * is, PromptInput's typed text is a difference no reader could see, and the
     * value itself is compared nowhere. On a clone, so the page is left alone.
     *
     * And a live announcer goes last among its siblings. zag appends its
     * `[data-live-announcer]` regions to a component's root at runtime, outside
     * the renderer's knowledge, so where they end up next to an element the
     * framework inserts later (a combobox's hidden input, say) is the
     * renderer's habit: React appends after them, Svelte and Vue insert before
     * an anchor that precedes them. Their presence and attributes are still
     * compared; only that order is not.
     */
    const serialise = (el: Element) => {
      const live = el.querySelectorAll("textarea");
      const announcers = el.querySelectorAll("[data-live-announcer]");
      if (live.length === 0 && announcers.length === 0) return el.outerHTML;
      const copy = el.cloneNode(true) as Element;
      copy.querySelectorAll("textarea").forEach((textarea, i) => {
        textarea.textContent = live[i]?.value ?? "";
      });
      copy.querySelectorAll("[data-live-announcer]").forEach((announcer) => {
        announcer.parentElement?.append(announcer);
      });
      return copy.outerHTML;
    };
    return [...mount, ...portalled].map(serialise).join("");
  });

  return { html, visible };
}

for (const scenario of SCENARIOS) {
  test(`${scenario.component} / ${scenario.name}`, async ({ page }) => {
    const { exclude, allow = [], allowTextIn = [] } = scenario;
    const allowed = allow.map((a) => a.attribute);
    const textAllowed = allowTextIn.map((a) => a.selector);

    const compared = comparedIn(scenario);
    const captured = {} as Record<Framework, Capture>;
    for (const framework of ["react", ...compared] as Framework[]) {
      captured[framework] = await run(page, framework, scenario);
    }

    for (const selector of scenario.visibilityMatches ?? []) {
      for (const framework of compared) {
        expect
          .soft(
            captured[framework].visible[selector],
            `${framework}: ${selector} is painted where React's is not, or the reverse`,
          )
          .toBe(captured.react.visible[selector]);
      }
    }

    for (const region of scenario.regions) {
      const shape = (html: string) =>
        withoutAllowed(contractOf(html, region, exclude, textAllowed), allowed);

      const expected = shape(captured.react.html);
      // A region that matches nothing would compare two empty arrays and pass.
      expect(expected.length, `${region} matched nothing in the React output`).toBeGreaterThan(0);

      for (const framework of compared) {
        expect.soft(shape(captured[framework].html), `${framework} / ${region}`).toEqual(expected);
      }
    }

    // Held to the same standard as the SSR gate's: a text allowance claims the
    // element carrying the difference cannot be read, and that is checkable.
    for (const { selector, reason } of allowTextIn) {
      const readable = hiddenFromAssistiveTech(captured.react.html, selector);
      expect(
        readable,
        `${selector} is readable by assistive tech, so this text difference is NOT invisible. ${reason}`,
      ).toEqual([]);
    }

    // And an attribute allowance claims no stylesheet reads it.
    for (const { attribute, reason } of allow) {
      expect(
        scenario.stylesheets?.length,
        `${attribute} is allowed but no stylesheets are listed`,
      ).toBeGreaterThan(0);
      for (const sheet of scenario.stylesheets ?? []) {
        const css = readFileSync(join(CORE_SRC, sheet), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
        expect(
          css,
          `${sheet} selects on ${attribute}, so this difference is NOT invisible. ${reason}`,
        ).not.toContain(`[${attribute}`);
      }
    }
  });
}

// The contract reads no `required`, so a box that dropped it compared equal.
// Zag marks every box of a required PinInput, not only its hidden input, and
// Angular marked none.
test("a required PinInput marks every box in every library", async ({ page }) => {
  const scenario = pinInputScenarios.find((s) => s.name === "required");
  if (!scenario) throw new Error('no PinInput scenario named "required"');
  for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
    await run(page, framework, scenario);
    const boxes = await page.evaluate(() =>
      [...document.querySelectorAll('[data-scope="pin-input"][data-part="input"]')].map((box) =>
        box.hasAttribute("required"),
      ),
    );
    expect(boxes.length, `${framework}: boxes`).toBeGreaterThan(0);
    expect(boxes, `${framework}: every box required`).toEqual(boxes.map(() => true));
  }
});

/**
 * The stacking rule, which is a computed style rather than an attribute and so
 * is the one thing here the contract comparison cannot see.
 *
 * Popover sits deliberately above Dialog, so a Select opened inside a Dialog
 * paints over its host instead of behind it. Zag implements that by writing an
 * inline z-index onto each positioner, read from the popup's own CSS rule — a
 * mechanism with no equivalent in Angular's CDK, whose overlays all share one
 * container. This is the assertion that port will have to satisfy.
 *
 * Its scenario is imported directly, not taken from `SCENARIOS`, so it runs on
 * every run, narrowed or not, like the Angular stacking test below. It used to
 * look the scenario up in `SCENARIOS`, which `QUALITY_COMPONENTS` filters. On any
 * run narrowed to a component other than `select-in-dialog`, the lookup came back
 * `undefined` and the test died with "Cannot read properties of undefined
 * (reading 'component')". Following the filter instead would mean this almost
 * never ran on a PR. What breaks stacking is a change to Select, Dialog or the
 * z-index tokens, and those narrow to `select` or `dialog` or run in full. Only
 * an edit to this scenario or its fixtures narrows to the composite slug
 * `select-in-dialog`.
 */
const SELECT_IN_DIALOG = selectInDialogScenarios.find((s) => s.component === "SelectInDialog");

test("a Select inside a Dialog paints above it", async ({ page }) => {
  const SELECT = '[data-scope="select"][data-part="positioner"]';
  const DIALOG = '[data-scope="dialog"][data-part="positioner"]';
  const scenario = SELECT_IN_DIALOG;
  if (!scenario) {
    throw new Error("scenarios/SelectInDialog.ts no longer exports a SelectInDialog scenario");
  }
  for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
    await run(page, framework, scenario);

    /**
     * Both positioners start at `z-index: auto`: zag writes the value in an
     * effect after mount, by reading it off the popup's own rule. Reading before
     * that lands gives NaN, which is a flaky test rather than a finding.
     */
    const settled = (selectors: { select: string; dialog: string }) => {
      const z = (selector: string) => {
        const el = document.querySelector(selector);
        return el ? Number(getComputedStyle(el).zIndex) : NaN;
      };
      const pair = { select: z(selectors.select), dialog: z(selectors.dialog) };
      return Number.isFinite(pair.select) && Number.isFinite(pair.dialog) ? pair : null;
    };
    const handle = await page.waitForFunction(
      settled,
      { select: SELECT, dialog: DIALOG },
      {
        timeout: 5_000,
      },
    );
    const { select, dialog } = (await handle.jsonValue())!;

    expect(select, `${framework}: select z-index`).toBeGreaterThan(0);
    expect.soft(select, `${framework}: select must paint above dialog`).toBeGreaterThan(dialog);
  }
});

/**
 * Every pointer target issue #228 found under 24px square (WCAG 2.5.8), which
 * the contract cannot see: a size is a computed style, not an attribute. The
 * a11y gate does not see it either, because axe-core ships its `target-size`
 * rule disabled, so axe's defaults never run it.
 *
 * Measured rather than left to axe, which passes a small target with nothing
 * close by and so would pass most of these on a bare harness page. Each case
 * is the smallest size the component comes in, and a selector that matches
 * nothing fails rather than passing on zero targets.
 *
 * Imported nowhere else and filtered by nothing, like the stacking tests, so it
 * runs on every run. The input adornment's rule lives in InputAffix.css, which
 * narrows to `input` rather than to any of the components that use it.
 */
const target = (
  component: string,
  name: string,
  props: Record<string, unknown>,
  targets: string,
  steps: Step[] = [],
): { scenario: BrowserScenario; targets: string } => ({
  scenario: { component, name, props, steps, regions: [] },
  targets,
});

const MULTIPLE = {
  options: FRUIT,
  label: "Fruit",
  size: "sm",
  multiple: true,
  defaultValue: ["a", "b"],
};
const SLIDES = ["First", "Second", "Third"].map((content) => ({ id: content, content }));
const CRUMBS = [
  { label: "Home", href: "/" },
  { label: "Library", href: "/library" },
  { label: "Data" },
];

const TARGETS = [
  target("DateInput", "sm", { label: "Date", size: "sm" }, ".input-affix__action"),
  target("PasswordInput", "sm", { label: "Password", size: "sm" }, ".input-affix__action"),
  target("DatePicker", "sm", { label: "Date", size: "sm" }, ".date-picker__trigger"),
  target("Select", "multiple, sm", MULTIPLE, ".select-field__clear, .tag__remove"),
  target("Combobox", "multiple, sm", MULTIPLE, ".combobox-field__clear, .tag__remove"),
  target("Tag", "removable, sm", { removable: true, size: "sm" }, ".tag__remove"),
  // The current dot is marked once the observer has measured a page.
  target("Carousel", "sm", { size: "sm", slides: SLIDES }, ".carousel__indicator", [
    { do: "wait", target: `${part("carousel", "indicator")}[data-current]` },
  ]),
  target("Breadcrumb", "default", { items: CRUMBS }, ".breadcrumb__link"),
];

/** Each visible target under `#mount` that is smaller than 24px either way, by its box. */
function undersizedTargets(selector: string): { count: number; small: string[] } {
  const targets = [...document.querySelectorAll<HTMLElement>(`#mount :is(${selector})`)].filter(
    (el) => el.checkVisibility({ visibilityProperty: true }),
  );
  const small = targets.flatMap((el) => {
    const { width, height } = el.getBoundingClientRect();
    // A hair under, for a subpixel layout rounding a 24px box down.
    return width < 23.99 || height < 23.99
      ? [`${el.className} ${Math.round(width * 10) / 10}x${Math.round(height * 10) / 10}`]
      : [];
  });
  return { count: targets.length, small };
}

for (const { scenario, targets } of TARGETS) {
  test(`touch targets: ${scenario.component} / ${scenario.name} is 24px square in every library`, async ({
    page,
  }) => {
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      const { count, small } = await page.evaluate(undersizedTargets, targets);
      expect.soft(count, `${framework}: no ${targets} to measure`).toBeGreaterThan(0);
      expect.soft(small, `${framework}: targets under 24px`).toEqual([]);
    }
  });
}

/**
 * The same stacking rule, in the one framework with no mechanism for it.
 *
 * Zag gives the other three libraries this for free: it writes the positioner's
 * `z-index` by reading the popup's own rule, so a popover opened inside a dialog
 * paints over it because `--z-index-popover` beats `--z-index-dialog`. The CDK
 * has no positioner. It parents every overlay to one container and stacks every
 * pane identically, so the same arrangement renders the popover *behind* its own
 * host — silently, with a perfectly correct DOM.
 *
 * This was the single largest risk in porting to Angular, and the plan called
 * for proving it before any component was written. `UioOverlayStacking`
 * reproduces zag's mechanism on the CDK pane; what follows is whether that is
 * enough.
 *
 * The levels are read from the stylesheet rather than written down here, so the
 * assertion is about the two surfaces' *relationship* — which is what the design
 * system actually promises — and moves with the tokens.
 */
test("Angular: a popover opened inside a dialog paints above it", async ({ page }) => {
  const POPOVER = '[data-scope="popover"][data-part="content"]';
  const DIALOG = '[data-scope="dialog"][data-part="content"]';

  await page.goto("/angular.html?component=PopoverInDialog&props=%7B%7D");
  await page.waitForSelector("html[data-parity-ready]", { state: "attached" });
  await page.locator('[data-scope="dialog"][data-part="trigger"]').click();
  await page.locator(DIALOG).waitFor({ timeout: 5_000 });
  await page.locator('[data-scope="popover"][data-part="trigger"]').click();
  await page.locator(POPOVER).waitFor({ timeout: 5_000 });

  const measured = await page.evaluate(
    ({ popoverSelector, dialogSelector }: { popoverSelector: string; dialogSelector: string }) => {
      const paneFor = (selector: string) => {
        const content = document.querySelector(selector);
        const pane = content?.closest(".cdk-overlay-pane");
        if (!pane) throw new Error(`no CDK pane around ${selector}`);
        return pane;
      };
      const zIndexOf = (element: Element) => Number(getComputedStyle(element).zIndex);
      const token = (name: string) =>
        Number(getComputedStyle(document.documentElement).getPropertyValue(name).trim());

      const popover = document.querySelector(popoverSelector)!;
      const box = popover.getBoundingClientRect();
      const topmost = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);

      return {
        popoverPane: zIndexOf(paneFor(popoverSelector)),
        dialogPane: zIndexOf(paneFor(dialogSelector)),
        popoverToken: token("--z-index-popover"),
        dialogToken: token("--z-index-dialog"),
        // The property the user actually experiences, and the only one that
        // cannot be satisfied by a number that happens to be larger.
        popoverIsOnTop: !!topmost && popover.contains(topmost),
        // Recorded because it is *why* the line above holds. CDK 21 shows every
        // overlay in the browser's top layer, where stacking is by show order
        // and z-index between them does not apply. If that ever changes, the
        // levels below become load-bearing rather than merely correct — and
        // this is the assertion that will say so.
        topLayerSurfaces: document.querySelectorAll("[popover]").length,
      };
    },
    { popoverSelector: POPOVER, dialogSelector: DIALOG },
  );

  // Each pane takes the level its own popup's rule computed — no hardcoding, no
  // second copy of the scale.
  expect(measured.popoverPane, "popover pane").toBe(measured.popoverToken);
  expect(measured.dialogPane, "dialog pane").toBe(measured.dialogToken);
  expect(measured.popoverPane).toBeGreaterThan(measured.dialogPane);
  expect(measured.popoverIsOnTop, "the popover must be the element under the pointer").toBe(true);
  expect(measured.topLayerSurfaces, "CDK still shows overlays in the top layer").toBe(2);
});

/**
 * A 320px phone (#231). The consumer audit that found these laid every
 * component in a 256px content box, a 320px window less 32px of margin each
 * side, so the page here does the same: 24px on top of the harness's 8px body
 * margin, set before anything mounts, so every library measures the same room.
 *
 * Nothing in the mount may reach past that box, element or line of text, and
 * the page may not scroll sideways. Three kinds of box are held to their own
 * edges instead. A popup (a NavigationMenu panel, placed under its trigger) may
 * run past the box but not past the window, and its content not past it. A
 * selection card's content may not run into the card's padding, which is how
 * text or a control squeezed out of a narrow card shows. And a scroll container
 * clips what is in it, so only the container is checked, by its content box:
 * Steps' row pads itself for its focus rings and takes the padding back with a
 * negative margin.
 *
 * One test per case, each mounting it in every library, and filtered like the
 * scenarios, by the components they name.
 */
const NARROW_VIEWPORT = { width: 320, height: 800 };
const NARROW_PAGE = "#mount { margin-inline: 24px; }";
const NARROW_POPUP = '[data-scope="navigation-menu"][data-part="content"]';
const NARROW_CONTAINED = ".selection-card";

/** Every part of the mount that reaches past the edge it is held to, as messages. In the page. */
function narrowOverflow({ popup, contained }: { popup: string; contained: string }): string[] {
  const mount = document.getElementById("mount")!;
  const inside = (r: DOMRect, padding?: CSSStyleDeclaration) =>
    padding
      ? {
          left: r.left + Number.parseFloat(padding.paddingLeft),
          right: r.right - Number.parseFloat(padding.paddingRight),
        }
      : { left: r.left, right: r.right };
  const scrolls = (el: Element) => getComputedStyle(el).overflowX !== "visible";
  /** The edges `node` is held to, or `null` when a container clips it. */
  const edgesOf = (node: Node): { left: number; right: number; what: string } | null => {
    if (node instanceof Element && node.matches(popup)) {
      return { left: 0, right: window.innerWidth, what: "the window" };
    }
    for (let el = node.parentElement; el && el !== mount; el = el.parentElement) {
      if (scrolls(el)) return null;
      if (el.matches(popup)) {
        return { ...inside(el.getBoundingClientRect()), what: `its ${el.className.split(" ")[0]}` };
      }
      if (el.matches(contained)) {
        const box = inside(el.getBoundingClientRect(), getComputedStyle(el));
        return { ...box, what: `its ${el.className.split(" ")[0]}'s padding` };
      }
    }
    return { ...inside(mount.getBoundingClientRect()), what: "the 256px box" };
  };
  const label = (node: Node) =>
    node instanceof Element
      ? `${node.tagName.toLowerCase()}${node.classList.length ? `.${[...node.classList].join(".")}` : ""}`
      : `"${node.textContent!.trim().slice(0, 24)}"`;
  const problems: string[] = [];
  const walker = document.createTreeWalker(mount, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    let rects: DOMRect[];
    if (node instanceof Element) {
      const style = getComputedStyle(node);
      if (style.visibility === "hidden") continue;
      const r = node.getBoundingClientRect();
      // Scroll containers by their content box; see above.
      rects = [scrolls(node) ? Object.assign(r.toJSON(), inside(r, style)) : r];
    } else {
      if (!node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      rects = [...range.getClientRects()];
    }
    const edges = edgesOf(node);
    if (!edges) continue;
    for (const r of rects) {
      // Nothing laid out, or a visually hidden 1px input.
      if (r.width <= 1 && r.height <= 1) continue;
      const past = Math.max(r.right - edges.right, edges.left - r.left);
      if (past > 0.5) problems.push(`${label(node)} runs ${Math.round(past)}px past ${edges.what}`);
    }
  }
  const sideways = document.documentElement.scrollWidth - window.innerWidth;
  if (sideways > 0) problems.unshift(`the page scrolls ${sideways}px sideways`);
  // A calendar's every row and cell says the same thing; the first few name it.
  return problems.length > 12
    ? [...problems.slice(0, 12), `and ${problems.length - 12} more`]
    : problems;
}

interface NarrowCase {
  scenario: BrowserScenario;
  /** What else has to hold, in one library, on the page the scenario left. */
  also?: (page: Page, framework: Framework) => Promise<void>;
}

const narrow = (
  component: string,
  name: string,
  props: Record<string, unknown>,
): BrowserScenario => ({
  component,
  name,
  props,
  steps: [],
  regions: [],
});

const softly = expect.configure({ soft: true });
const IN_2026 = { min: "2026-01-01", max: "2026-12-31" };
const STEPS_FIVE = ["Account", "Profile", "Billing", "Review", "Confirm"].map((title) => ({
  title,
  description: `${title} details`,
  content: title,
}));

/** The current step's trigger lies inside the row's visible part. */
async function currentStepInView(page: Page): Promise<string> {
  return page.evaluate(() => {
    const row = document.querySelector("#mount .steps__list");
    const current = row?.querySelector(".steps__trigger[data-current]");
    if (!row || !current) return "no current step";
    const r = row.getBoundingClientRect();
    const c = current.getBoundingClientRect();
    return c.left >= r.left - 0.5 && c.right <= r.right + 0.5
      ? "in view"
      : `"${current.textContent?.trim()}" at ${Math.round(c.left)}–${Math.round(c.right)}, row ${Math.round(r.left)}–${Math.round(r.right)}`;
  });
}

/** From the last step back to the first, each one scrolled to as it becomes current. */
async function stepsFollowTheCurrentStep(page: Page, framework: Framework): Promise<void> {
  expect
    .soft(await currentStepInView(page), `${framework}: the last step, on mount`)
    .toBe("in view");
  for (let index = STEPS_FIVE.length - 2; index >= 0; index--) {
    await page.locator('#mount [data-part="prev-trigger"]').click();
    await page
      .locator(`#mount [data-part="trigger"][id$=":${index}"][data-current]`)
      .waitFor({ state: "attached", timeout: 5_000 });
  }
  expect
    .soft(await currentStepInView(page), `${framework}: the first step, after Back`)
    .toBe("in view");
}

/** Which of the pagination row's items are painted, by their names. */
function paginationShows(): string[] {
  return [...document.querySelectorAll("#mount .pagination__list > li")]
    .filter((li) => li.getClientRects().length > 0)
    .map(
      (li) =>
        li.querySelector("[aria-label]")?.getAttribute("aria-label") ?? li.textContent!.trim(),
    );
}

const NARROW: NarrowCase[] = [
  { scenario: narrow("Calendar", "a month", { defaultValue: "2026-03-18", ...IN_2026 }) },
  {
    scenario: narrow("Calendar", "a range with presets", {
      mode: "range",
      presets: [
        { label: "Spring break", value: { start: "2026-03-09", end: "2026-03-13" } },
        { label: "Launch day", value: "2026-03-20" },
      ],
      defaultValue: { start: "2026-03-09", end: "2026-03-13" },
      ...IN_2026,
    }),
  },
  {
    scenario: narrow("CheckboxCardGroup", "three columns", {
      label: "Extras",
      columns: 3,
      options: [
        { value: "backups", label: "Backups", description: "Nightly, kept for thirty days." },
        { value: "support", label: "Support", description: "A reply within a working day." },
        { value: "audit", label: "Audit log", description: "Every change, with who made it." },
      ],
    }),
  },
  {
    scenario: narrow("RadioCardGroup", "four small columns", {
      label: "Plan",
      columns: 4,
      size: "sm",
      options: [
        { value: "starter", label: "Starter" },
        { value: "team", label: "Team" },
        { value: "business", label: "Business" },
        { value: "custom", label: "Custom" },
      ],
    }),
  },
  {
    scenario: narrow("NavigationMenu", "two columns, open", {
      defaultValue: "product",
      items: [
        {
          value: "product",
          label: "Product",
          columns: 2,
          links: [
            { href: "/reports", title: "Reports", description: "Charts of every metric." },
            { href: "/alerts", title: "Alerts", description: "Hear about changes as they happen." },
          ],
        },
        { value: "pricing", label: "Pricing", href: "/pricing" },
      ],
    }),
  },
  { scenario: narrow("PinInput", "six large cells", { length: 6, size: "lg", label: "Code" }) },
  { scenario: narrow("PinInput", "eight cells", { length: 8, label: "Code" }) },
  {
    scenario: narrow("Toolbar", "eight buttons", {
      more: ["Strikethrough", "Code", "Quote", "List"],
    }),
  },
  {
    scenario: narrow("Pagination", "nine items", { page: 5, count: 10 }),
    // Previous, "Page 5 of 10" and next, and every number back once the
    // window is wide enough for them, and gone again when it narrows.
    also: async (page, framework) => {
      // Fitting the row inside the ResizeObserver's callback resized what the
      // browser was still reporting on, which it reports as a loop at `window`
      // (#382). Heard from here on, through every resize below.
      await page.evaluate(() => {
        const loops: string[] = [];
        (window as unknown as { resizeLoops: string[] }).resizeLoops = loops;
        window.addEventListener("error", (event) => {
          if (/ResizeObserver loop/.test(event.message)) loops.push(event.message);
        });
      });
      const compact = ["Previous page", "Page 5 of 10", "Next page"];
      expect.soft(await page.evaluate(paginationShows), `${framework}: at 320px`).toEqual(compact);
      await page.setViewportSize({ width: 1280, height: NARROW_VIEWPORT.height });
      await softly
        .poll(() => page.evaluate(paginationShows), {
          message: `${framework}: at 1280px`,
          timeout: 5_000,
        })
        .toEqual([
          "Previous page",
          "Go to page 1",
          "Jump to a page between 2 and 3",
          "Go to page 4",
          "Go to page 5",
          "Go to page 6",
          "Jump to a page between 7 and 9",
          "Go to page 10",
          "Next page",
        ]);
      // The widths the issue went through, each given two frames to settle.
      for (const width of [1024, 768, 320, 700, 1280, 360, 900]) {
        await page.setViewportSize({ width, height: NARROW_VIEWPORT.height });
        await page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        );
      }
      await page.setViewportSize(NARROW_VIEWPORT);
      await softly
        .poll(() => page.evaluate(paginationShows), {
          message: `${framework}: back at 320px`,
          timeout: 5_000,
        })
        .toEqual(compact);
      expect
        .soft(
          await page.evaluate(
            () => (window as unknown as { resizeLoops: string[] }).resizeLoops,
          ),
          `${framework}: no ResizeObserver loop while resizing`,
        )
        .toEqual([]);
    },
  },
  {
    scenario: narrow("Steps", "five steps, the last current", {
      steps: STEPS_FIVE,
      defaultStep: 4,
    }),
    also: stepsFollowTheCurrentStep,
  },
  {
    scenario: {
      ...narrow("Steps", "rtl: five steps, the last current", {
        steps: STEPS_FIVE,
        defaultStep: 4,
      }),
      dir: "rtl",
    },
    also: stepsFollowTheCurrentStep,
  },
];

for (const { scenario, also } of NARROW) {
  if (!inFilter(scenario.component)) continue;
  test(`narrow: ${scenario.component} / ${scenario.name} fits a 320px screen in every library`, async ({
    page,
  }) => {
    // Four mounts, and Pagination's resizes and Steps' clicks besides.
    test.setTimeout(90_000);
    await page.setViewportSize(NARROW_VIEWPORT);
    await page.addInitScript((css) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }, NARROW_PAGE);
    for (const framework of renderedIn(scenario)) {
      await run(page, framework, scenario);
      expect
        .soft(
          await page.evaluate(narrowOverflow, { popup: NARROW_POPUP, contained: NARROW_CONTAINED }),
          `${framework}: ${scenario.component} at 320px`,
        )
        .toEqual([]);
      await also?.(page, framework);
    }
  });
}

/**
 * Where a surface lands right to left, which no attribute records.
 *
 * The contract compares `data-side` and `data-placement`, so the four already
 * have to agree on what a surface is *called*. What they could still disagree
 * on is where it is drawn. The CDK reads `start` and `end` against the page's
 * direction, while floating-ui (and so Ark) keeps `left` and `right` physical;
 * an Angular popover named `right` could sit on the left with a perfect DOM.
 * The Sheet's `start` and the toast's `bottom-end` corner are logical in all
 * four, through the stylesheet and zag's insets, and land on the right and the
 * bottom left.
 *
 * Imported directly rather than taken from `SCENARIOS`, like the stacking tests
 * above, so it runs on every run whatever the narrowing.
 */
/**
 * An anchored surface keeps zag's 8px `overflowPadding` from the window's edge
 * (#288). Angular's CDK surfaces had no viewport margin, so a popover pushed
 * back on screen sat against the edge. A geometry check, because positions are
 * not part of the contract. 390px wide, as the issue measured it.
 *
 * The popover is aligned to its trigger's end, so it would run off the left
 * edge and has to be pushed in. The context menu is opened at the right end of
 * its target, where it no longer fits beside the cursor: every library has to
 * keep 8px clear, and Angular has to land where zag does (`bottom-end`, the
 * other alignment, before trying another side).
 */
const EDGE = 8;

test("a popover pushed back on screen keeps 8px from the edge in every library", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const base = popoverScenarios.find((s) => s.name === "open")!;
  const popover = { ...base, name: "open at the end", props: { contentProps: { align: "end" } } };
  for (const framework of ["react", ...comparedIn(popover)] as Framework[]) {
    await run(page, framework, popover);
    // Polled: the positioner is placed a frame or two after the content opens.
    await page
      .waitForFunction(
        (edge) => {
          const content = document.querySelector('[data-scope="popover"][data-part="content"]');
          if (!content) return false;
          const box = content.getBoundingClientRect();
          return box.width > 0 && Math.abs(box.left - edge) <= 0.5;
        },
        EDGE,
        { timeout: 5_000 },
      )
      .catch(async () => {
        const left = await page
          .locator('[data-scope="popover"][data-part="content"]')
          .evaluate((el) => el.getBoundingClientRect().left);
        throw new Error(`${framework}: the popover's left edge is at ${left}px, not ${EDGE}px`);
      });
  }
});

test("a context menu opened by the right edge keeps 8px from it in every library", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const closed = contextMenuScenarios.find((s) => s.name === "closed")!;
  const placements = new Map<Framework, string | null>();
  for (const framework of ["react", ...comparedIn(closed)] as Framework[]) {
    await run(page, framework, closed);
    const target = (await page
      .locator('[data-scope="menu"][data-part="context-trigger"]')
      .first()
      .boundingBox())!;
    await page.mouse.click(target.x + target.width - 4, target.y + 4, { button: "right" });
    const content = page.locator('[data-scope="menu"][data-part="content"][data-state="open"]');
    await expect(content).toBeVisible();
    await page.waitForFunction(
      () => !!document.querySelector('[data-scope="menu"][data-part="content"][data-placement]'),
      undefined,
      { timeout: 5_000 },
    );
    const { right, placement } = await content.evaluate((el) => ({
      right: el.getBoundingClientRect().right,
      placement: el.getAttribute("data-placement"),
    }));
    expect.soft(right, `${framework}: the menu's right edge`).toBeLessThanOrEqual(390 - EDGE + 0.5);
    placements.set(framework, placement);
  }
  for (const [framework, placement] of placements) {
    expect.soft(placement, `${framework}: data-placement`).toBe(placements.get("react"));
  }
});

/**
 * Where a context menu opened without a pointer hangs (#363): from the start
 * corner of its trigger area, as if the area had been right-clicked there. The
 * top-left corner, or the top-right one under `dir="rtl"`, with the menu's
 * `sideOffset` (4px) below it. Ark left such a menu above the window and the
 * CDK put it in the page's top-left corner, and no attribute shows either: a
 * geometry check.
 *
 * The page's own margin is widened so the area's corners sit well inside the
 * window. At the harness's 8px they coincide with the 8px every library keeps
 * from the window's edge, which would put a menu pushed in from the top-left
 * corner of the page exactly where this one belongs.
 *
 * A right-click still places the menu at the pointer, opened or not: a
 * library that mistook it for a menu without one would move it to the corner
 * a frame later. The Ark libraries land 4px along from the pointer and Angular
 * on it, a difference recorded in Angular's `PointerSurface`.
 */
const CONTEXT_MENU_INSET = "#mount { margin: 120px 200px; }";
const CONTEXT_MENU_GAP = 4;

interface MenuGeometry {
  area: { left: number; right: number; top: number };
  menu: { left: number; right: number; top: number; bottom: number };
  placement: string | null;
  window: number;
}

/** The area's box and the open menu's, once zag has placed it and a few frames have passed. */
async function menuGeometry(page: Page, framework: Framework): Promise<MenuGeometry> {
  const placed = '[data-scope="menu"][data-part="content"][data-state="open"][data-placement]';
  await page.waitForSelector(placed, { timeout: 5_000 }).catch((cause) => {
    throw new Error(`${framework}: the context menu was never placed`, { cause });
  });
  return page.evaluate(async (placed) => {
    // Long enough for a placement that should not happen (the corner, after a
    // right-click) to have happened: zag defers each one to the next frame.
    for (let i = 0; i < 4; i++) await new Promise((done) => requestAnimationFrame(done));
    const area = document.querySelector('[data-scope="menu"][data-part="context-trigger"]')!;
    const content = document.querySelector(placed)!;
    const a = area.getBoundingClientRect();
    const c = content.getBoundingClientRect();
    return {
      area: { left: a.left, right: a.right, top: a.top },
      menu: { left: c.left, right: c.right, top: c.top, bottom: c.bottom },
      placement: content.getAttribute("data-placement"),
      window: window.innerWidth,
    };
  }, placed);
}

for (const dir of [undefined, "rtl"] as const) {
  test(`${dir ? "rtl: " : ""}a context menu opened without a pointer hangs from its area's start corner in every library`, async ({
    page,
  }) => {
    await page.addInitScript((css) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }, CONTEXT_MENU_INSET);
    const named = (name: string) => {
      const scenario = contextMenuScenarios.find((s) => s.name === name)!;
      return dir ? { ...scenario, dir } : scenario;
    };
    const rtl = dir === "rtl";
    const start = (box: { left: number; right: number }) => (rtl ? box.right : box.left);

    /** The menu hangs from the pointer: the gap below it, and its start edge 0 to 4px back. */
    const atPointer = (what: string, { menu }: MenuGeometry, x: number, y: number) => {
      const back = (x - start(menu)) * (rtl ? -1 : 1);
      expect.soft(menu.top, `${what}: the menu's top`).toBe(y + CONTEXT_MENU_GAP);
      expect.soft(back >= 0 && back <= 4, `${what}: its start edge is ${back}px back`).toBe(true);
    };

    const cornered = new Map<Framework, MenuGeometry>();
    for (const framework of renderedIn(named("open"))) {
      await run(page, framework, named("open"));
      const geometry = await menuGeometry(page, framework);
      cornered.set(framework, geometry);

      const { area } = geometry;
      const x = rtl ? area.right - 300 : area.left + 300;
      const y = area.top + 6;
      await page.mouse.click(x, y, { button: "right" });
      await page
        .waitForFunction(
          (top) => {
            const content = document.querySelector('[data-scope="menu"][data-part="content"]');
            return !!content && Math.abs(content.getBoundingClientRect().top - top) <= 0.5;
          },
          y + CONTEXT_MENU_GAP,
          { timeout: 5_000 },
        )
        .catch(() => {
          throw new Error(`${framework}: a right-click on the open menu's area did not move it`);
        });
      atPointer(`${framework}, right-clicked open`, await menuGeometry(page, framework), x, y);

      await run(page, framework, named("closed"));
      await page.mouse.click(x, y, { button: "right" });
      atPointer(`${framework}, right-clicked closed`, await menuGeometry(page, framework), x, y);
    }

    // React, the reference, against the corner itself.
    const react = cornered.get("react")!;
    const clear = rtl ? react.window - react.area.right : react.area.left;
    expect(clear, "the area's start edge is well clear of the window's").toBeGreaterThan(EDGE * 4);
    expect(start(react.menu), "React: the menu's start edge").toBe(start(react.area));
    expect(react.menu.top, "React: the menu's top").toBe(react.area.top + CONTEXT_MENU_GAP);
    expect(react.placement).toBe("bottom-start");
    // The others, against React: the same box, and the same name for it.
    for (const [framework, geometry] of cornered) {
      expect.soft(geometry.menu, `${framework}: the menu's box`).toEqual(react.menu);
      expect.soft(geometry.placement, `${framework}: data-placement`).toBe(react.placement);
    }
  });
}

/**
 * What a ColorPicker's slider thumbs are filled with (#289): the hue thumb with
 * the pure hue, so it matches its track, and the alpha thumb with the colour at
 * its transparency. Inline styles are not part of the contract, so the computed
 * fills are compared with React's. A colour with alpha, so the two differ.
 */
test("a ColorPicker's slider thumbs are filled as Ark fills them in every library", async ({ page }) => {
  const picker = colorPickerScenarios.find((s) => s.name === "hex with alpha")!;
  const fills = new Map<Framework, Record<string, string>>();
  for (const framework of ["react", ...comparedIn(picker)] as Framework[]) {
    await run(page, framework, picker);
    fills.set(
      framework,
      await page.evaluate(() =>
        Object.fromEntries(
          ["hue", "alpha"].map((channel) => {
            const thumb = document.querySelector(
              `[data-scope="color-picker"][data-part="channel-slider-thumb"][data-channel="${channel}"]`,
            );
            return [channel, thumb ? getComputedStyle(thumb).backgroundColor : "missing"];
          }),
        ),
      ),
    );
  }
  for (const [framework, fill] of fills) {
    expect.soft(fill, `${framework}: thumb fills`).toEqual(fills.get("react"));
  }
});

/**
 * An open list follows its field's width when the window narrows (#234).
 * zag's popper watches the reference and re-measures `--reference-width`; the
 * CDK re-placed Angular's list but kept its first width, so a list sized to a
 * full-width field ran off a narrowed window. Widths are not in the contract.
 */
for (const [component, scenarios, reference] of [
  ["Select", selectScenarios, '[data-scope="select"][data-part="trigger"]'],
  ["Combobox", comboboxScenarios, '[data-scope="combobox"][data-part="control"]'],
] as const) {
  test(`an open ${component} list follows its field when the window narrows in every library`, async ({
    page,
  }) => {
    const open = scenarios.find((s) => s.name === "open")!;
    const content = `[data-scope="${component.toLowerCase()}"][data-part="content"]`;
    const widths = () =>
      page.evaluate(
        ([reference, content]) => ({
          field: document.querySelector(reference)!.getBoundingClientRect().width,
          list: document.querySelector(content)!.getBoundingClientRect().width,
        }),
        [reference, content] as const,
      );
    // The list is a little wider than its field in every library; what must
    // hold is that the difference survives the resize, and is React's.
    const overhang = new Map<Framework, number>();
    for (const framework of ["react", ...comparedIn(open)] as Framework[]) {
      // The field fills the harness's page, so the window resizes it.
      await page.setViewportSize({ width: 1280, height: 800 });
      await run(page, framework, open);
      await expect.poll(async () => (await widths()).list).toBeGreaterThan(1000);
      const wide = await widths();
      overhang.set(framework, Math.round(wide.list - wide.field));
      await page.setViewportSize({ width: 600, height: 800 });
      await expect
        .poll(async () => (await widths()).field, { message: `${framework}: the field narrowed` })
        .toBeLessThan(wide.field - 100);
      await expect
        .poll(
          async () => {
            const { field, list } = await widths();
            return Math.round(list - field);
          },
          { message: `${framework}: the list's width less the field's, narrowed`, timeout: 5_000 },
        )
        .toBe(overhang.get(framework));
    }
    for (const [framework, by] of overhang) {
      expect.soft(by, `${framework}: the list's width less the field's`).toBe(overhang.get("react"));
    }
  });
}

/**
 * A Marquee's copies after mount, which the comparisons above never see: they
 * settle on one count and compare it, and the count can go on to be wrong in
 * all four libraries alike (#237).
 *
 * `autoFill` promises there is never a gap: enough copies to cover the root,
 * plus one. zag kept its measurement in a ref that never re-renders, so the
 * count stayed whatever the last render had read. A marquee drawn at 1280px
 * and widened to 1920 kept its ten copies and opened a gap, and in WebKit Vue
 * and Svelte read before the layout settled and drew more than React. Every
 * library now recounts a horizontal marquee from the latest measurement, so:
 *
 * - widened, narrowed, or with wider content, the count is zag's own sum for
 *   what the page now measures, the same in every library;
 * - a root whose width comes from its copies, in a box that shrinks to fit
 *   them, does not grow itself a copy at a time, which a recount alone would;
 * - a vertical marquee, which is always as tall as its copies, keeps zag's
 *   single measurement however its copies change.
 *
 * Gated on the filter by hand, as they name Marquee themselves.
 */
interface MarqueeTrack {
  /** The root's `clientWidth`, and the first copy's: what zag divides. */
  root: number;
  content: number;
  /** The viewport's `clientWidth`. */
  viewport: number;
  copies: number;
  /** How far into its pass each copy is, in whole milliseconds, without repeats. */
  phases: number[];
}

const marqueeTrack = (page: Page): Promise<MarqueeTrack> =>
  page.evaluate(() => {
    const root = document.querySelector<HTMLElement>(
      '#mount [data-scope="marquee"][data-part="root"]',
    )!;
    const viewport = root.querySelector<HTMLElement>(
      '[data-scope="marquee"][data-part="viewport"]',
    )!;
    const copies = viewport.querySelectorAll<HTMLElement>(
      '[data-scope="marquee"][data-part="content"]',
    );
    const phases = [...copies].map((copy) => {
      const time = copy.getAnimations().find((a) => "animationName" in a)?.currentTime;
      return Math.round(Number(time ?? -1));
    });
    return {
      root: root.clientWidth,
      content: copies[0]!.clientWidth,
      viewport: viewport.clientWidth,
      copies: copies.length,
      phases: [...new Set(phases)],
    };
  });

/** zag's count: copies enough to cover the root, and one more. */
const marqueeFilled = ({ root, content }: MarqueeTrack) =>
  (content > 0 && content < root ? Math.ceil(root / content) : 1) + 1;

/** Long enough for a count that feeds on itself to show it: a copy a frame. */
const marqueeFrames = (page: Page, frames: number) =>
  page.evaluate(
    (frames) =>
      new Promise<void>((done) => {
        const next = (left: number) =>
          left === 0 ? done() : requestAnimationFrame(() => next(left - 1));
        next(frames);
      }),
    frames,
  );

const marqueeNamed = (name: string): BrowserScenario => {
  const scenario = marqueeScenarios.find((s) => s.name === name);
  if (!scenario) throw new Error(`no Marquee scenario named "${name}"`);
  return scenario;
};

/** Wider copies: every item 2rem wider on each side. */
const MARQUEE_WIDER_ITEMS = ".marquee__item { padding-inline: 2rem; }";

if (inFilter("Marquee")) {
  test("Marquee recounts its copies when the window or its content changes width, in every library", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const scenario = marqueeNamed("default");
    const changes: { name: string; change: () => Promise<unknown> }[] = [
      {
        name: "widened to 1920px",
        change: () => page.setViewportSize({ width: 1920, height: 800 }),
      },
      {
        name: "narrowed to 640px",
        change: () => page.setViewportSize({ width: 640, height: 800 }),
      },
      {
        name: "with wider items",
        change: () => page.addStyleTag({ content: MARQUEE_WIDER_ITEMS }),
      },
    ];
    const counts = new Map<Framework, number[]>();
    for (const framework of renderedIn(scenario)) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await run(page, framework, scenario);
      const mounted = await marqueeTrack(page);
      expect.soft(mounted.copies, `${framework}: copies at mount`).toBe(marqueeFilled(mounted));
      const seen = [mounted.copies];
      for (const { name, change } of changes) {
        const before = await marqueeTrack(page);
        await change();
        // The page has to have moved first, or the count is being checked
        // against the measurement it already had.
        await expect
          .poll(
            async () => {
              const now = await marqueeTrack(page);
              return now.root !== before.root || now.content !== before.content;
            },
            { message: `${framework}: the marquee ${name}` },
          )
          .toBe(true);
        await expect
          .poll(
            async () => {
              const now = await marqueeTrack(page);
              return `${now.copies} copies of ${now.content}px in ${now.root}px, ${marqueeFilled(now)} needed`;
            },
            { message: `${framework}: the copies, ${name}` },
          )
          .toMatch(/^(\d+) copies .* \1 needed$/);
        const after = await marqueeTrack(page);
        // A copy added now starts its pass from the beginning unless it is put
        // in step with the first, and the track opens a gap where it lags.
        expect.soft(after.phases, `${framework}: the copies move in step, ${name}`).toHaveLength(1);
        seen.push(after.copies);
      }
      // A recount renders inside no ResizeObserver callback, so none loops.
      expect.soft(await windowErrors(page), `${framework} raised an error on window`).toEqual([]);
      counts.set(framework, seen);
    }
    for (const [framework, seen] of counts) {
      expect
        .soft(seen, `${framework}: copies at mount, then after each change`)
        .toEqual(counts.get("react"));
    }
  });

  for (const [box, css] of [
    ["an inline-block", "#mount { display: inline-block; }"],
    ["a flex item with an auto width", "#mount { display: flex; }"],
    ["a grid item with an auto width", "#mount { display: grid; justify-content: start; }"],
    ["a max-content box", "#mount { width: max-content; }"],
  ] as const) {
    test(`Marquee in ${box} is as wide as its copies, and does not grow itself more, in every library`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      const scenario = marqueeNamed("default");
      await page.addInitScript((css) => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      }, css);
      const counts = new Map<Framework, number>();
      for (const framework of renderedIn(scenario)) {
        await run(page, framework, scenario);
        await marqueeFrames(page, 30);
        const settled = await marqueeTrack(page);
        // The box really is shrinking to fit: the viewport is as wide as its
        // copies, give or take a pixel of rounding for each.
        expect
          .soft(
            Math.abs(settled.viewport - settled.copies * settled.content),
            `${framework}: the viewport is as wide as its ${settled.copies} copies`,
          )
          .toBeLessThanOrEqual(settled.copies);
        // At most what a root two copies wide asks for, with a pixel over.
        expect.soft(settled.copies, `${framework}: copies in ${box}`).toBeLessThanOrEqual(4);
        // And it has stopped there.
        await marqueeFrames(page, 30);
        expect
          .soft((await marqueeTrack(page)).copies, `${framework}: copies thirty frames later`)
          .toBe(settled.copies);
        expect.soft(await windowErrors(page), `${framework} raised an error on window`).toEqual([]);
        counts.set(framework, settled.copies);
      }
      for (const [framework, copies] of counts) {
        expect.soft(copies, `${framework}: copies in ${box}`).toBe(counts.get("react"));
      }
    });
  }

  test("Marquee, vertical, keeps the copies of its first measurement when the window or its content changes, in every library", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const scenario = marqueeNamed("orientation/vertical");
    const counts = new Map<Framework, number>();
    for (const framework of renderedIn(scenario)) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await run(page, framework, scenario);
      const mounted = await marqueeTrack(page);
      await page.setViewportSize({ width: 640, height: 800 });
      // Taller copies, which the observers report. The root is as tall as its
      // copies, so a count from this measurement would ask for one more, and
      // then another.
      await page.addStyleTag({ content: ".marquee__item { padding-block: 2rem; }" });
      await marqueeFrames(page, 30);
      expect
        .soft((await marqueeTrack(page)).copies, `${framework}: copies, after the change`)
        .toBe(mounted.copies);
      counts.set(framework, mounted.copies);
    }
    for (const [framework, copies] of counts) {
      expect.soft(copies, `${framework}: copies`).toBe(counts.get("react"));
    }
  });
}

/**
 * ImageCropper geometry, which no attribute records: inline styles are not in
 * the contract, and the zoom reaches the page only through `onZoomChange`.
 *
 * - #310: the picture is shown whole. The viewport takes its shape, as tall as
 *   the size allows or as wide as the field, whichever runs out first, and is
 *   centred in the width it leaves; the image fills it exactly.
 * - #316: a crop survives the window narrowing and widening again. zag scales
 *   a crop by each axis separately when its viewport changes shape; a viewport
 *   that keeps the picture's shape only ever scales, so the crop comes back.
 * - #315: forty steps out from the most zoomed in land on exactly 1, as forty
 *   reported changes, in every library.
 *
 * Gated on the filter by hand, as they name ImageCropper themselves.
 */
const picture = (width: number, height: number) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<rect width="${width}" height="${height}" fill="#7aa6c2"/></svg>`,
  );

interface CropperGeometry {
  natural: { width: number; height: number };
  root: { left: number; right: number; width: number };
  viewport: { left: number; right: number; top: number; width: number; height: number };
  image: { left: number; top: number; width: number; height: number };
  crop: { left: number; top: number; right: number; bottom: number; width: number; height: number };
}

const cropperGeometry = (page: Page) =>
  page.evaluate((): CropperGeometry => {
    const q = (name: string) => {
      const el = document.querySelector(`#mount [data-scope="image-cropper"][data-part="${name}"]`);
      if (!el) throw new Error(`no image-cropper ${name}`);
      return el;
    };
    const image = q("image") as HTMLImageElement;
    const viewport = q("viewport").getBoundingClientRect();
    const box = (r: DOMRect) => ({ left: r.left, top: r.top, width: r.width, height: r.height });
    const crop = q("selection").getBoundingClientRect();
    const root = (q("viewport").closest(".image-cropper") ?? q("viewport")).getBoundingClientRect();
    return {
      natural: { width: image.naturalWidth, height: image.naturalHeight },
      root: { left: root.left, right: root.right, width: root.width },
      viewport: { ...box(viewport), right: viewport.right },
      image: box(image.getBoundingClientRect()),
      // Relative to the viewport, so it reads the same wherever the box sits.
      crop: {
        left: crop.left - viewport.left,
        top: crop.top - viewport.top,
        right: viewport.right - crop.right,
        bottom: viewport.bottom - crop.bottom,
        width: crop.width,
        height: crop.height,
      },
    };
  });

const cropper = (name: string, props: Record<string, unknown>, dir?: "rtl"): BrowserScenario => ({
  component: "ImageCropper",
  name,
  props,
  steps: [{ do: "wait", target: `${part("image-cropper", "selection")}[data-measured]` }],
  regions: ["#mount"],
  ...(dir ? { dir } : {}),
});

if (inFilter("ImageCropper")) {
  for (const [name, width, height, dir] of [
    ["a 3:2 picture", 600, 400],
    ["a wide picture", 1800, 600],
    ["a tall picture", 300, 600],
    ["a picture smaller than the box", 100, 100],
    ["a wide picture, right to left", 1800, 600, "rtl"],
  ] as const) {
    test(`ImageCropper shows ${name} whole, centred, in its shape, in every library`, async ({
      page,
    }) => {
      const scenario = cropper(name, { src: picture(width, height) }, dir);
      for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
        await mountScenario(page, framework, scenario);
        const { natural, root, viewport, image } = await cropperGeometry(page);
        const at = `${framework}, ${width}x${height}`;
        expect.soft(natural, `${at}: the picture loaded`).toEqual({ width, height });
        // The picture's shape, so it is shown whole at zoom 1.
        expect
          .soft(viewport.width / viewport.height, `${at}: the box's ratio`)
          .toBeCloseTo(width / height, 2);
        for (const side of ["left", "top", "width", "height"] as const) {
          expect
            .soft(
              Math.abs(image[side] - viewport[side]),
              `${at}: the image fills the box (${side})`,
            )
            .toBeLessThan(0.5);
        }
        // As tall as `md` allows (280px), unless the field's width runs out first.
        expect.soft(viewport.height, `${at}: no taller than the size`).toBeLessThanOrEqual(280.5);
        expect
          .soft(viewport.width, `${at}: no wider than the field`)
          .toBeLessThanOrEqual(root.width + 0.5);
        const full = (a: number, b: number) => Math.abs(a - b) < 0.5;
        expect
          .soft(
            full(viewport.height, 280) || full(viewport.width, root.width),
            `${at}: as big as it can be`,
          )
          .toBe(true);
        // Centred in the width it leaves, whichever way the text runs.
        expect
          .soft(
            Math.abs(viewport.left - root.left - (root.right - viewport.right)),
            `${at}: centred`,
          )
          .toBeLessThan(1);
      }
    });
  }

  for (const [name, props] of [
    ["a square crop", { aspectRatio: 1 }],
    ["a crop placed by the page", { initialCrop: { x: 20, y: 20, width: 120, height: 90 } }],
  ] as const) {
    test(`ImageCropper: ${name} comes back to its size when the window narrows and widens, in every library`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      // Wide enough that the box is 840px at 1280 and has to shrink at 560.
      const scenario = cropper(name, { src: picture(1800, 600), ...props });
      const narrowed = new Map<Framework, CropperGeometry["crop"]>();
      for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
        await page.setViewportSize({ width: 1280, height: 800 });
        await mountScenario(page, framework, scenario);
        const before = (await cropperGeometry(page)).crop;
        await page.setViewportSize({ width: 560, height: 800 });
        await expect
          .poll(async () => (await cropperGeometry(page)).viewport.width)
          .toBeLessThan(560);
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
        );
        const narrow = (await cropperGeometry(page)).crop;
        narrowed.set(framework, narrow);
        // Its shape kept, not squeezed on one axis.
        expect
          .soft(narrow.width / narrow.height, `${framework}: the crop's shape, narrowed`)
          .toBeCloseTo(before.width / before.height, 2);
        // Scaled with the box, so still inside it: Angular's stayed where it
        // was, partly out of view, until it ported zag's resize (#314).
        for (const side of ["left", "top", "right", "bottom"] as const) {
          expect
            .soft(narrow[side], `${framework}: inside the box, narrowed (${side})`)
            .toBeGreaterThan(-0.5);
        }
        await page.setViewportSize({ width: 1280, height: 800 });
        await expect
          .poll(async () => (await cropperGeometry(page)).viewport.width)
          .toBeGreaterThan(800);
        await expect
          .poll(
            async () => {
              const { crop } = await cropperGeometry(page);
              return Math.max(
                Math.abs(crop.width - before.width),
                Math.abs(crop.height - before.height),
              );
            },
            { message: `${framework}: the crop's size, widened again` },
          )
          .toBeLessThanOrEqual(1);
      }
      await page.setViewportSize({ width: 1280, height: 800 });
      for (const [framework, narrow] of narrowed) {
        for (const side of ["left", "top", "width", "height"] as const) {
          expect
            .soft(
              Math.abs(narrow[side] - narrowed.get("react")![side]),
              `${framework}: the crop narrowed, as React's (${side})`,
            )
            .toBeLessThan(0.5);
        }
      }
    });
  }

  test("ImageCropper: forty steps out from 5 land on exactly 1, in every library", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const scenario = cropper("zoom steps", { src: "/media/photo.svg", onZoomChange: RECORD });
    const reported = new Map<Framework, unknown[]>();
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      await page.locator(part("image-cropper", "selection")).focus();
      // More presses than it takes, both ways: the extra ones must report nothing.
      for (let i = 0; i < 45; i++) await page.keyboard.press("Equal");
      for (let i = 0; i < 45; i++) await page.keyboard.press("Minus");
      const calls = await page.evaluate(
        () => (window as ParityWindow).__parityCalls?.["onZoomChange"] ?? [],
      );
      reported.set(framework, calls);
      expect.soft(calls.length, `${framework}: changes reported`).toBe(80);
      expect.soft(calls[39], `${framework}: the fortieth step in`).toBe(5);
      expect.soft(calls.at(-1), `${framework}: the fortieth step out`).toBe(1);
    }
    for (const [framework, calls] of reported) {
      expect.soft(calls, `${framework}: the zooms reported`).toEqual(reported.get("react"));
    }
  });

  /**
   * A new picture, given to a mounted cropper. Its box takes the new shape, and
   * an `initialCrop` has to come out as the new picture's first load lays it
   * out: zag lays one out without recording the viewport it measured, so a kept
   * machine rescaled it from the old box, one axis at a time (120 by 90 became
   * 40 by 90). The three zag libraries make a new machine per picture; Angular
   * lays the crop out again on every load.
   *
   * The zoom is controlled, so it has to hold across the swap and still follow
   * the page afterwards; and the crop box had focus, which must not be left on
   * a node that is gone.
   */
  /** The new picture has loaded, and the machine has it. */
  const pictureShown = (page: Page, src: string) =>
    page.waitForFunction((src) => {
      const image = document.querySelector(
        '#mount [data-scope="image-cropper"][data-part="image"]',
      );
      const selection = document.querySelector(
        '#mount [data-scope="image-cropper"][data-part="selection"]',
      );
      return (
        image?.getAttribute("src") === src &&
        image.hasAttribute("data-ready") &&
        !!selection?.hasAttribute("data-measured")
      );
    }, src);

  for (const [name, width] of [
    ["a narrower picture", 300],
    ["a picture narrower than the crop", 150],
  ] as const) {
    test(`ImageCropper lays an initial crop out afresh for ${name}, in every library`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      const initialCrop = { x: 20, y: 20, width: 120, height: 90 };
      const next = picture(width, 600);
      const fresh = cropper("first load", { src: next, initialCrop, zoom: 2 });
      const swapped = cropper("swapped", { src: picture(1800, 600), initialCrop, zoom: 2 });
      const zoomOf = () =>
        page.evaluate(() => {
          const root = document.querySelector(
            '#mount [data-scope="image-cropper"][data-part="root"]',
          );
          return Number(/--image-zoom:\s*([-0-9.e]+)/.exec(root?.getAttribute("style") ?? "")?.[1]);
        });
      const crops = new Map<Framework, CropperGeometry["crop"]>();
      for (const framework of ["react", ...comparedIn(fresh)] as Framework[]) {
        await mountScenario(page, framework, fresh);
        const expected = (await cropperGeometry(page)).crop;
        crops.set(framework, expected);

        await mountScenario(page, framework, swapped);
        await page.locator(part("image-cropper", "selection")).focus();
        await page.evaluate((src) => (window as ParityWindow).__paritySetProps?.({ src }), next);
        await pictureShown(page, next);
        await expect
          .poll(async () => (await cropperGeometry(page)).viewport.width, {
            message: `${framework}: the box took the new shape`,
          })
          .toBeCloseTo(width * (280 / 600), 0);
        // The machine hears of the new box from a ResizeObserver, a frame or two
        // later, and that is where a kept machine rescaled the crop.
        await page.evaluate(
          () =>
            new Promise((done) =>
              requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 100))),
            ),
        );
        const crop = (await cropperGeometry(page)).crop;
        for (const side of ["left", "top", "width", "height"] as const) {
          expect
            .soft(
              Math.abs(crop[side] - expected[side]),
              `${framework}: the crop, as a first load lays it out (${side})`,
            )
            .toBeLessThan(0.5);
        }
        expect.soft(await zoomOf(), `${framework}: the controlled zoom, after the swap`).toBe(2);
        await page.evaluate(() => (window as ParityWindow).__paritySetProps?.({ zoom: 3 }));
        await expect
          .poll(zoomOf, {
            message: `${framework}: the controlled zoom follows the page after the swap`,
          })
          .toBe(3);
        expect
          .soft(
            await page.evaluate(() => document.activeElement?.isConnected ?? true),
            `${framework}: focus is on a node still in the page`,
          )
          .toBe(true);
      }
      // 120 by 90 fits the narrower picture's 140px box as asked.
      if (width === 300) {
        const { left, top, width: w, height: h } = crops.get("react")!;
        expect.soft([left, top, w, h], "react: the first load's crop").toEqual([20, 20, 120, 90]);
      }
      for (const [framework, crop] of crops) {
        expect.soft(crop, `${framework}: the first load's crop`).toEqual(crops.get("react"));
      }
    });
  }

  test("ImageCropper keeps its zoom for a new picture, and reports nothing for it, in every library", async ({
    page,
  }) => {
    const scenario = cropper("zoomed, then swapped", {
      src: "/media/photo.svg",
      onZoomChange: RECORD,
    });
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      await page.locator(part("image-cropper", "selection")).focus();
      for (let i = 0; i < 5; i++) await page.keyboard.press("Equal");
      const next = picture(300, 600);
      await page.evaluate((src) => (window as ParityWindow).__paritySetProps?.({ src }), next);
      await pictureShown(page, next);
      const zoom = await page.evaluate(() => {
        const root = document.querySelector(
          '#mount [data-scope="image-cropper"][data-part="root"]',
        );
        return Number(/--image-zoom:\s*([-0-9.e]+)/.exec(root?.getAttribute("style") ?? "")?.[1]);
      });
      expect.soft(zoom, `${framework}: the zoom after the swap`).toBeCloseTo(1.5, 6);
      const calls = await page.evaluate(
        () => (window as ParityWindow).__parityCalls?.["onZoomChange"] ?? [],
      );
      expect.soft(calls, `${framework}: the zooms reported`).toEqual([1.1, 1.2, 1.3, 1.4, 1.5]);
    }
  });

  /**
   * #314: the picture moves as well as the crop. Angular could not pan, the
   * wheel scrolled the page instead of zooming, and a fixed crop could choose
   * nothing. What a page can read of it is the root's `--image-zoom` and
   * `--image-offset-x`/`-y` and where the image is drawn, none of which is in
   * the DOM contract. These read all three and hold every library to React's
   * numbers, which are written out too, from a running React cropper over the
   * 420 by 280 picture, so a change to the shared rules shows as well as a
   * library drifting from them.
   */
  interface CropperMotion {
    zoom: number;
    offset: { x: number; y: number };
    viewport: { width: number; height: number };
    /** The image's box, from the viewport's corner. */
    image: { left: number; top: number; width: number; height: number };
  }

  const cropperMotion = (page: Page) =>
    page.evaluate((): CropperMotion => {
      const q = (name: string) => {
        const el = document.querySelector(
          `#mount [data-scope="image-cropper"][data-part="${name}"]`,
        );
        if (!el) throw new Error(`no image-cropper ${name}`);
        return el;
      };
      const style = q("root").getAttribute("style") ?? "";
      const read = (name: string) => Number(new RegExp(`${name}:\\s*([-0-9.e]+)`).exec(style)?.[1]);
      const viewport = q("viewport").getBoundingClientRect();
      const image = q("image").getBoundingClientRect();
      return {
        zoom: read("--image-zoom"),
        offset: { x: read("--image-offset-x"), y: read("--image-offset-y") },
        viewport: { width: viewport.width, height: viewport.height },
        image: {
          left: image.left - viewport.left,
          top: image.top - viewport.top,
          width: image.width,
          height: image.height,
        },
      };
    });

  /** A reading against what it should be, and the image drawn where it says. */
  const expectMotion = (
    at: string,
    actual: CropperMotion,
    expected: { zoom: number; offset: { x: number; y: number } },
  ) => {
    expect.soft(actual.zoom, `${at}: the zoom`).toBeCloseTo(expected.zoom, 6);
    expect.soft(actual.offset.x, `${at}: the offset (x)`).toBeCloseTo(expected.offset.x, 6);
    expect.soft(actual.offset.y, `${at}: the offset (y)`).toBeCloseTo(expected.offset.y, 6);
    // Scaled about the viewport's centre, then moved by the offset.
    const { width, height } = actual.viewport;
    const drawn = {
      left: (width * (1 - actual.zoom)) / 2 + actual.offset.x,
      top: (height * (1 - actual.zoom)) / 2 + actual.offset.y,
      width: width * actual.zoom,
      height: height * actual.zoom,
    };
    for (const side of ["left", "top", "width", "height"] as const) {
      expect
        .soft(Math.abs(actual.image[side] - drawn[side]), `${at}: the image drawn (${side})`)
        .toBeLessThan(0.5);
    }
  };

  /** Every library's readings, each as React's, to a millionth. */
  const expectAsReact = (seen: Map<Framework, CropperMotion[]>) => {
    const reference = seen.get("react")!;
    for (const [framework, readings] of seen) {
      expect.soft(readings.length, `${framework}: readings`).toBe(reference.length);
      readings.forEach((reading, i) => {
        const react = reference[i]!;
        for (const [name, a, b] of [
          ["zoom", reading.zoom, react.zoom],
          ["offset x", reading.offset.x, react.offset.x],
          ["offset y", reading.offset.y, react.offset.y],
        ] as const) {
          expect.soft(a, `${framework}: reading ${i + 1}, ${name}, as React's`).toBeCloseTo(b, 6);
        }
      });
    }
  };

  const panningParts = (page: Page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('#mount [data-scope="image-cropper"][data-panning]')].map(
        (el) => el.getAttribute("data-part"),
      ),
    );

  test("ImageCropper pans a zoomed picture by dragging it, as far as its edges, in every library", async ({
    page,
  }) => {
    const scenario = cropper("zoomed, then panned", { src: "/media/photo.svg", zoom: 2 });
    const seen = new Map<Framework, CropperMotion[]>();
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      const viewport = (await page.locator(part("image-cropper", "viewport")).boundingBox())!;
      // From a corner the crop box leaves uncovered.
      const from = { x: viewport.x + viewport.width - 10, y: viewport.y + viewport.height - 10 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x - 110, from.y - 70, { steps: 5 });
      expect
        .soft(await panningParts(page), `${framework}: what says it is panning, mid-drag`)
        .toEqual(["root", "selection", "grid", "grid"]);
      await page.mouse.up();
      expect.soft(await panningParts(page), `${framework}: panning, let go`).toEqual([]);
      const moved = await cropperMotion(page);
      expectMotion(`${framework}, dragged`, moved, { zoom: 2, offset: { x: -110, y: -70 } });
      // Much further than the picture can go: it stops with its corner on the
      // viewport's.
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x - 1000, from.y - 1000, { steps: 5 });
      await page.mouse.up();
      const far = await cropperMotion(page);
      expectMotion(`${framework}, dragged far`, far, { zoom: 2, offset: { x: -210, y: -140 } });
      seen.set(framework, [moved, far]);
    }
    expectAsReact(seen);
  });

  test("ImageCropper zooms with the wheel about the pointer, and the page stays put, in every library", async ({
    page,
  }) => {
    const scenario = cropper("wheeled", {
      src: "/media/photo.svg",
      maxZoom: 1.3,
      onZoomChange: RECORD,
    });
    const seen = new Map<Framework, CropperMotion[]>();
    const scrollY = () => page.evaluate(() => window.scrollY);
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      // A page scrolled partway, so a wheel that reached it would move it
      // either way.
      await page.evaluate(() => {
        document.body.insertAdjacentHTML("afterbegin", '<div style="height: 400px"></div>');
        document.body.insertAdjacentHTML("beforeend", '<div style="height: 3000px"></div>');
        window.scrollTo(0, 200);
      });
      await expect.poll(scrollY).toBe(200);
      const viewport = (await page.locator(part("image-cropper", "viewport")).boundingBox())!;
      await page.mouse.move(viewport.x + 60, viewport.y + 50);
      // Three notches in, to the 1.3 maximum, each waited for so that none is
      // folded into the next; and one at it, which changes nothing and still is
      // not the page's.
      for (const zoom of [1.1, 1.2, 1.3]) {
        await page.mouse.wheel(0, -100);
        await expect.poll(async () => (await cropperMotion(page)).zoom).toBeCloseTo(zoom, 6);
      }
      await page.mouse.wheel(0, -100);
      const zoomedIn = await cropperMotion(page);
      expectMotion(`${framework}, wheeled in`, zoomedIn, { zoom: 1.3, offset: { x: 45, y: 27 } });
      // One out, about the far corner, which would uncover the near one: the
      // offset is clamped so the picture still covers the viewport.
      await page.mouse.move(viewport.x + 400, viewport.y + 260);
      await page.mouse.wheel(0, 100);
      await expect.poll(async () => (await cropperMotion(page)).zoom).toBeCloseTo(1.2, 6);
      const zoomedOut = await cropperMotion(page);
      expectMotion(`${framework}, wheeled out`, zoomedOut, { zoom: 1.2, offset: { x: 42, y: 28 } });
      seen.set(framework, [zoomedIn, zoomedOut]);
      // Long enough for a scroll the wheel started to have moved the page.
      await page.waitForTimeout(300);
      expect.soft(await scrollY(), `${framework}: the page under the wheel`).toBe(200);
      const calls = await page.evaluate(
        () => (window as ParityWindow).__parityCalls?.["onZoomChange"] ?? [],
      );
      expect.soft(calls, `${framework}: the zooms reported`).toEqual([1.1, 1.2, 1.3, 1.2]);
      // The same wheel below the cropper is the page's: the check above could
      // not pass on a page that cannot scroll.
      await page.mouse.move(viewport.x + 10, viewport.y + viewport.height + 100);
      await page.mouse.wheel(0, 200);
      await expect
        .poll(scrollY, { message: `${framework}: the page scrolls beside the cropper` })
        .toBeGreaterThan(200);
    }
    expectAsReact(seen);
  });

  test("ImageCropper keeps a square crop square when Alt+Arrow resizes it, in every library", async ({
    page,
  }) => {
    const scenario = cropper("square, resized by keyboard", {
      src: "/media/photo.svg",
      aspectRatio: 1,
    });
    const crops = new Map<Framework, CropperGeometry["crop"]>();
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      await page.locator(part("image-cropper", "selection")).focus();
      for (let i = 0; i < 3; i++) await page.keyboard.press("Alt+ArrowLeft");
      await page.keyboard.press("Shift+Alt+ArrowDown");
      const { crop } = await cropperGeometry(page);
      crops.set(framework, crop);
      expect.soft(crop.width, `${framework}: the crop's width`).toBeCloseTo(231, 2);
      expect.soft(crop.height, `${framework}: the crop's height`).toBeCloseTo(231, 2);
    }
    for (const [framework, crop] of crops) {
      expect.soft(crop, `${framework}: the crop, as React's`).toEqual(crops.get("react"));
    }
  });

  test("ImageCropper moves the picture under a fixed crop, by pointer and by keyboard, in every library", async ({
    page,
  }) => {
    const scenario = cropper("fixed, panned", { src: "/media/photo.svg", fixedCropArea: true });
    const seen = new Map<Framework, CropperMotion[]>();
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      const before = (await cropperGeometry(page)).crop;
      const selection = page.locator(part("image-cropper", "selection"));
      const box = (await selection.boundingBox())!;
      // On the crop box itself, which under a fixed crop moves the picture.
      const from = { x: box.x + 100, y: box.y + 100 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x - 50, from.y + 20, { steps: 5 });
      expect
        .soft(await panningParts(page), `${framework}: what says it is panning, mid-drag`)
        .toEqual(["root", "selection", "grid", "grid"]);
      const dragging = await cropperMotion(page);
      // At zoom 1 the picture can travel until its edge meets the crop's, and
      // only sideways: the crop is the picture's full height.
      await page.mouse.move(from.x - 300, from.y + 20, { steps: 5 });
      await page.mouse.up();
      const far = await cropperMotion(page);
      // A handle is no grip for the picture.
      const handle = (await page
        .locator(`${part("image-cropper", "handle")}[data-position="e"]`)
        .boundingBox())!;
      await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
      await page.mouse.down();
      await page.mouse.move(handle.x + 60, handle.y + 60, { steps: 3 });
      await page.mouse.up();
      const handled = await cropperMotion(page);
      // The arrows move the picture, Shift ten at a time.
      await selection.focus();
      for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      const keyed = await cropperMotion(page);
      expectMotion(`${framework}, dragging`, dragging, { zoom: 1, offset: { x: -50, y: 0 } });
      expectMotion(`${framework}, dragged far`, far, { zoom: 1, offset: { x: -70, y: 0 } });
      expectMotion(`${framework}, a handle dragged`, handled, {
        zoom: 1,
        offset: { x: -70, y: 0 },
      });
      expectMotion(`${framework}, arrows`, keyed, { zoom: 1, offset: { x: -55, y: 0 } });
      expect
        .soft((await cropperGeometry(page)).crop, `${framework}: the crop box stayed put`)
        .toEqual(before);
      seen.set(framework, [dragging, far, handled, keyed]);
    }
    expectAsReact(seen);
  });

  test("ImageCropper zooms a pinch about its midpoint and pans with it, in every library", async ({
    page,
  }) => {
    const scenario = cropper("pinched", { src: "/media/photo.svg", onZoomChange: RECORD });
    const seen = new Map<Framework, CropperMotion[]>();
    /** Touches on the viewport, at points from its corner, as a finger sends them. */
    const touch = (type: string, points: [number, number][]) =>
      page.evaluate(
        ({ type, points }) => {
          const viewport = document.querySelector(
            '#mount [data-scope="image-cropper"][data-part="viewport"]',
          )!;
          const { left, top } = viewport.getBoundingClientRect();
          const touches = points.map(
            ([x, y], i) =>
              new Touch({
                identifier: i + 1,
                target: viewport,
                clientX: left + x,
                clientY: top + y,
              }),
          );
          viewport.dispatchEvent(
            new TouchEvent(type, {
              touches,
              targetTouches: touches,
              changedTouches: touches,
              bubbles: true,
              cancelable: true,
            }),
          );
        },
        { type, points },
      );
    const pinching = () =>
      page.evaluate(() =>
        document
          .querySelector('#mount [data-scope="image-cropper"][data-part="root"]')!
          .hasAttribute("data-pinch"),
      );
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      await touch("touchstart", [
        [80, 100],
        [120, 100],
      ]);
      expect.soft(await pinching(), `${framework}: data-pinch, two fingers down`).toBe(true);
      // Spread from 40px apart to 60: the zoom by the square of 1.5.
      await touch("touchmove", [
        [70, 100],
        [130, 100],
      ]);
      const spread = await cropperMotion(page);
      // Both fingers moved together: a pan alone.
      await touch("touchmove", [
        [60, 90],
        [120, 90],
      ]);
      const panned = await cropperMotion(page);
      // Closed to 20: the scale is held at 0.5, and the zoom lands on 1.
      await touch("touchmove", [
        [80, 90],
        [100, 90],
      ]);
      const closed = await cropperMotion(page);
      await touch("touchend", []);
      expect.soft(await pinching(), `${framework}: data-pinch, fingers up`).toBe(false);
      expectMotion(`${framework}, spread`, spread, { zoom: 2.25, offset: { x: 137.5, y: 50 } });
      expectMotion(`${framework}, panned`, panned, { zoom: 2.25, offset: { x: 127.5, y: 40 } });
      expectMotion(`${framework}, closed`, closed, { zoom: 1, offset: { x: 0, y: 0 } });
      const calls = await page.evaluate(
        () => (window as ParityWindow).__parityCalls?.["onZoomChange"] ?? [],
      );
      expect.soft(calls, `${framework}: the zooms reported`).toEqual([2.25, 1]);
      seen.set(framework, [spread, panned, closed]);
    }
    expectAsReact(seen);
  });

  test("ImageCropper zooms about the crop's centre when the page sets the zoom, in every library", async ({
    page,
  }) => {
    const scenario = cropper("zoom set by the page", { src: "/media/photo.svg", zoom: 2 });
    const seen = new Map<Framework, CropperMotion[]>();
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      const viewport = (await page.locator(part("image-cropper", "viewport")).boundingBox())!;
      const from = { x: viewport.x + viewport.width - 10, y: viewport.y + viewport.height - 10 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x - 110, from.y - 70, { steps: 5 });
      await page.mouse.up();
      // In, about the crop's centre, which is the viewport's: the offset grows
      // with the zoom.
      await page.evaluate(() => (window as ParityWindow).__paritySetProps?.({ zoom: 3 }));
      await expect.poll(async () => (await cropperMotion(page)).zoom).toBe(3);
      const zoomedIn = await cropperMotion(page);
      // All the way out, clamped back to centred.
      await page.evaluate(() => (window as ParityWindow).__paritySetProps?.({ zoom: 1 }));
      await expect.poll(async () => (await cropperMotion(page)).zoom).toBe(1);
      const zoomedOut = await cropperMotion(page);
      expectMotion(`${framework}, set to 3`, zoomedIn, { zoom: 3, offset: { x: -165, y: -105 } });
      expectMotion(`${framework}, set to 1`, zoomedOut, { zoom: 1, offset: { x: 0, y: 0 } });
      seen.set(framework, [zoomedIn, zoomedOut]);
    }
    expectAsReact(seen);
  });

  /**
   * #311: `onAreaChange(area, getCroppedImage)`, the part of the picture the
   * crop holds in the picture's own pixels, at the end of each change. Every
   * library follows core's `trackImageCropperArea` for when, and React, Svelte
   * and Vue read the area from zag's `getCropData()` where Angular works it out
   * from its own state, so these hold the calls themselves to React's, call for
   * call. The numbers written out are React's, over the 600 by 400 picture in
   * its 420 by 280 box (a scale of 600 / 420).
   */
  const reportedAreas = (page: Page) =>
    page.evaluate(() =>
      ((window as ParityWindow).__parityCalls?.["onAreaChange"] ?? []).map(
        (call) => (call as unknown[])[0],
      ),
    );

  /** Each library's calls, and React's, the same. */
  const expectAreasAsReact = (seen: Map<Framework, unknown[]>) => {
    for (const [framework, areas] of seen) {
      expect.soft(areas, `${framework}: the areas reported, as React's`).toEqual(seen.get("react"));
    }
  };

  const area = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });

  /**
   * Two notches of the wheel in, at the pointer, sent from inside the page so
   * that they are one wheel zoom, reported once. Sent as two `page.mouse.wheel`
   * calls, each was a round trip to the browser, and on a slow runner they
   * landed further apart than the wheel's rest (`IMAGE_CROPPER_WHEEL_REST_MS`):
   * two zooms, so two areas, and every later one a place out. One wheel of -200
   * is not the same either: a notch steps the zoom by its delta's sign alone.
   * The second notch waits for the first to show in the root's `--image-zoom`,
   * since React's machine zooms from the zoom it last rendered, and goes while
   * the first is still resting.
   */
  const wheelInTwice = (page: Page, pointer: { x: number; y: number }) =>
    page.evaluate(
      async ({ x, y, rest }) => {
        const root = document.querySelector<HTMLElement>(
          '#mount [data-scope="image-cropper"][data-part="root"]',
        )!;
        const zoom = () => root.style.getPropertyValue("--image-zoom");
        // At the element under the pointer, as the browser's own wheel is.
        const notch = () =>
          document.elementFromPoint(x, y)!.dispatchEvent(
            new WheelEvent("wheel", {
              bubbles: true,
              cancelable: true,
              composed: true,
              view: window,
              clientX: x,
              clientY: y,
              deltaY: -100,
              deltaMode: WheelEvent.DOM_DELTA_PIXEL,
            }),
          );
        const before = zoom();
        const sent = performance.now();
        notch();
        while (zoom() === before && performance.now() - sent < rest) {
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        if (performance.now() - sent >= rest) {
          throw new Error(`the first notch took ${rest} ms or more to show, so the wheel rested`);
        }
        notch();
      },
      { ...pointer, rest: IMAGE_CROPPER_WHEEL_REST_MS },
    );

  test("ImageCropper reports the picture's area at the end of each change, in every library", async ({
    page,
  }) => {
    const scenario = cropper("area reported", {
      src: "/media/photo.svg",
      onAreaChange: RECORD,
    });
    const seen = new Map<Framework, unknown[]>();
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      const reported = (n: number, what: string) =>
        expect
          .poll(async () => (await reportedAreas(page)).length, {
            message: `${framework}: reported, ${what}`,
          })
          .toBe(n);
      // Laid out on the loaded picture: the default crop, 80% of the box.
      await reported(1, "loaded");

      // Each key press, as its own area.
      const selection = page.locator(part("image-cropper", "selection"));
      await selection.focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await reported(3, "two key presses");

      // A drag, once, when it ends.
      const box = (await selection.boundingBox())!;
      await page.mouse.move(box.x + 50, box.y + 50);
      await page.mouse.down();
      await page.mouse.move(box.x + 80, box.y + 60, { steps: 4 });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 50)));
      expect.soft((await reportedAreas(page)).length, `${framework}: reported mid-drag`).toBe(3);
      await page.mouse.up();
      await reported(4, "a drag");

      // A resize from the west edge.
      const handle = (await page
        .locator(`${part("image-cropper", "handle")}[data-position="w"]`)
        .boundingBox())!;
      const grip = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 };
      await page.mouse.move(grip.x, grip.y);
      await page.mouse.down();
      await page.mouse.move(grip.x + 40, grip.y, { steps: 4 });
      await page.mouse.up();
      await reported(5, "a resize");

      // Two notches of the wheel, reported once it rests.
      const viewport = (await page.locator(part("image-cropper", "viewport")).boundingBox())!;
      const pointer = { x: viewport.x + 30, y: viewport.y + 30 };
      await page.mouse.move(pointer.x, pointer.y);
      await wheelInTwice(page, pointer);
      await reported(6, "a wheel zoom");

      // A pan, from a corner the crop leaves uncovered.
      await page.mouse.move(viewport.x + 5, viewport.y + 5);
      await page.mouse.down();
      await page.mouse.move(viewport.x + 25, viewport.y + 15, { steps: 4 });
      await page.mouse.up();
      await reported(7, "a pan");

      // A new picture, laid out afresh at the zoom the last one ended at.
      await page.evaluate(
        (src) => (window as ParityWindow).__paritySetProps?.({ src }),
        picture(900, 300),
      );
      await reported(8, "a new picture");
      seen.set(framework, await reportedAreas(page));
    }
    expect
      .soft(seen.get("react"), "React's areas")
      .toEqual([
        area(60, 40, 480, 320),
        area(61, 40, 480, 320),
        area(63, 40, 480, 320),
        area(106, 54, 480, 320),
        area(163, 54, 423, 320),
        area(143, 52, 352, 267),
        area(136, 45, 352, 267),
        area(150, 50, 600, 200),
      ]);
    expectAreasAsReact(seen);
  });

  test("ImageCropper reports a zoom the page set, and the picture moved under a fixed crop, in every library", async ({
    page,
  }) => {
    const zoomed = cropper("area, zoom set by the page", {
      src: "/media/photo.svg",
      zoom: 1,
      onAreaChange: RECORD,
    });
    const fixed = cropper("area, fixed crop", {
      src: "/media/photo.svg",
      fixedCropArea: true,
      onAreaChange: RECORD,
    });
    const seen = new Map<Framework, unknown[]>();
    for (const framework of ["react", ...comparedIn(zoomed)] as Framework[]) {
      await mountScenario(page, framework, zoomed);
      const count = async () => (await reportedAreas(page)).length;
      await expect.poll(count).toBe(1);
      await page.evaluate(() => (window as ParityWindow).__paritySetProps?.({ zoom: 2 }));
      await expect.poll(count, { message: `${framework}: reported, zoom set` }).toBe(2);
      // The same zoom again changes nothing, and reports nothing.
      await page.evaluate(() => (window as ParityWindow).__paritySetProps?.({ zoom: 2 }));
      await page.evaluate(() => new Promise((r) => setTimeout(r, 100)));
      const areas = await reportedAreas(page);

      await mountScenario(page, framework, fixed);
      await expect.poll(count).toBe(1);
      const selection = page.locator(part("image-cropper", "selection"));
      await selection.focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Shift+ArrowLeft");
      await expect.poll(count, { message: `${framework}: reported, arrows` }).toBe(3);
      const box = (await selection.boundingBox())!;
      await page.mouse.move(box.x + 50, box.y + 50);
      await page.mouse.down();
      await page.mouse.move(box.x + 20, box.y + 50, { steps: 4 });
      await page.mouse.up();
      await expect.poll(count, { message: `${framework}: reported, dragged` }).toBe(4);
      seen.set(framework, [...areas, ...(await reportedAreas(page))]);
    }
    expect.soft(seen.get("react"), "React's areas").toEqual([
      area(60, 40, 480, 320),
      // Zoom 2 about the crop's centre: half as much picture.
      area(180, 120, 240, 160),
      // The fixed crop is the box's full height, centred; the arrows and the
      // drag move the picture under it.
      area(100, 0, 400, 400),
      area(99, 0, 400, 400),
      area(113, 0, 400, 400),
      area(156, 0, 400, 400),
    ]);
    expectAreasAsReact(seen);
  });

  test("ImageCropper reports a pinch when its fingers lift, in every library", async ({ page }) => {
    const scenario = cropper("area, pinched", { src: "/media/photo.svg", onAreaChange: RECORD });
    const touch = (type: string, points: [number, number][]) =>
      page.evaluate(
        ({ type, points }) => {
          const viewport = document.querySelector(
            '#mount [data-scope="image-cropper"][data-part="viewport"]',
          )!;
          const { left, top } = viewport.getBoundingClientRect();
          const touches = points.map(
            ([x, y], i) =>
              new Touch({
                identifier: i + 1,
                target: viewport,
                clientX: left + x,
                clientY: top + y,
              }),
          );
          viewport.dispatchEvent(
            new TouchEvent(type, {
              touches,
              targetTouches: touches,
              changedTouches: touches,
              bubbles: true,
              cancelable: true,
            }),
          );
        },
        { type, points },
      );
    const seen = new Map<Framework, unknown[]>();
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      const count = async () => (await reportedAreas(page)).length;
      await expect.poll(count).toBe(1);
      await touch("touchstart", [
        [80, 100],
        [120, 100],
      ]);
      await touch("touchmove", [
        [70, 100],
        [130, 100],
      ]);
      await touch("touchmove", [
        [60, 90],
        [120, 90],
      ]);
      await page.evaluate(() => new Promise((r) => setTimeout(r, 50)));
      expect.soft(await count(), `${framework}: reported mid-pinch`).toBe(1);
      await touch("touchend", []);
      await expect.poll(count, { message: `${framework}: reported, lifted` }).toBe(2);
      seen.set(framework, await reportedAreas(page));
    }
    expect
      .soft(seen.get("react"), "React's areas")
      .toEqual([area(60, 40, 480, 320), area(112, 103, 213, 142)]);
    expectAreasAsReact(seen);
  });

  test("ImageCropper's getCroppedImage draws the area at its size, as React's does, in every library", async ({
    page,
  }) => {
    const scenario = cropper("area, drawn", { src: "/media/photo.svg", onAreaChange: RECORD });
    const drawn = new Map<Framework, string>();
    for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
      await mountScenario(page, framework, scenario);
      // Zoomed and panned, so the drawing has the whole transform to undo.
      const viewport = (await page.locator(part("image-cropper", "viewport")).boundingBox())!;
      const pointer = { x: viewport.x + 30, y: viewport.y + 30 };
      await page.mouse.move(pointer.x, pointer.y);
      await wheelInTwice(page, pointer);
      await expect.poll(async () => (await reportedAreas(page)).length).toBe(2);
      await page.mouse.move(viewport.x + 5, viewport.y + 5);
      await page.mouse.down();
      await page.mouse.move(viewport.x + 25, viewport.y + 15, { steps: 4 });
      await page.mouse.up();
      await expect.poll(async () => (await reportedAreas(page)).length).toBe(3);
      const result = await page.evaluate(async () => {
        const calls = (window as ParityWindow).__parityCalls?.["onAreaChange"] ?? [];
        const [area, getCroppedImage] = calls.at(-1) as [
          { width: number; height: number },
          (options?: Record<string, unknown>) => Promise<Blob | string | null>,
        ];
        const size = async (image: Blob | string | null) => {
          if (image === null) return null;
          if (typeof image === "string") {
            const element = new Image();
            element.src = image;
            await element.decode();
            return [element.naturalWidth, element.naturalHeight];
          }
          const bitmap = await createImageBitmap(image);
          return [bitmap.width, bitmap.height, image.type];
        };
        const png = (await getCroppedImage({ output: "dataUrl" })) as string;
        return {
          area: [area.width, area.height],
          blob: await size(await getCroppedImage()),
          jpeg: await size(await getCroppedImage({ output: "dataUrl", type: "image/jpeg" })),
          small: await size(await getCroppedImage({ maxSize: { width: 100, height: 100 } })),
          png,
        };
      });
      const [width, height] = result.area as [number, number];
      expect
        .soft(result.blob, `${framework}: the blob's size`)
        .toEqual([width, height, "image/png"]);
      expect.soft(result.jpeg, `${framework}: the JPEG's size`).toEqual([width, height]);
      // Scaled down into 100 by 100, keeping its shape.
      expect
        .soft(result.small?.slice(0, 2), `${framework}: the image under maxSize`)
        .toEqual([100, Math.round((100 * height) / width)]);
      drawn.set(framework, result.png);
    }
    for (const [framework, png] of drawn) {
      expect.soft(png === drawn.get("react"), `${framework}: the pixels, as React's`).toBe(true);
    }
  });
}

const rtl = (scenarios: BrowserScenario[], name: string): BrowserScenario => {
  const scenario = scenarios.find((s) => s.name === name);
  if (!scenario) throw new Error(`no scenario named "${name}"`);
  return { ...scenario, name: `rtl: ${name}`, dir: "rtl" };
};

// One test per surface: each mounts in all four libraries, and the three
// together outgrew Playwright's 30s budget on a busy CI shard.
test("rtl: a popover lands on the side it reports in every library", async ({ page }) => {
  const popover = rtl(popoverScenarios, "open with side and offset");
  for (const framework of ["react", ...comparedIn(popover)] as Framework[]) {
    await run(page, framework, popover);
    // A popover asking for `right` may flip for lack of room; whichever side it
    // reports, it has to be drawn on that side of its trigger. Polled, because
    // the positioner is placed a frame or two after the content opens.
    await page
      .waitForFunction(
        () => {
          const trigger = document.querySelector('[data-scope="popover"][data-part="trigger"]');
          const content = document.querySelector('[data-scope="popover"][data-part="content"]');
          if (!trigger || !content) return false;
          const t = trigger.getBoundingClientRect();
          const c = content.getBoundingClientRect();
          const side = content.getAttribute("data-side");
          if (side === "right") return c.left >= t.right - 1;
          if (side === "left") return c.right <= t.left + 1;
          return false;
        },
        undefined,
        { timeout: 5_000 },
      )
      .catch(() => {
        throw new Error(`${framework}: the popover is not drawn on the side it reports`);
      });
  }
});

test("rtl: a start sheet lands against the right edge in every library", async ({ page }) => {
  const sheet = rtl(sheetScenarios, "open from the left");
  for (const framework of ["react", ...comparedIn(sheet)] as Framework[]) {
    await run(page, framework, sheet);
    // `start` is the right edge under rtl. Polled, because the panel slides in.
    await page
      .waitForFunction(
        () => {
          const panel = document.querySelector('[data-scope="dialog"][data-part="content"]');
          return !!panel && Math.abs(panel.getBoundingClientRect().right - window.innerWidth) <= 1;
        },
        undefined,
        { timeout: 5_000 },
      )
      .catch(() => {
        throw new Error(`${framework}: a start sheet is not against the right edge`);
      });
  }
});

test("rtl: a bottom-end toast lands in the bottom left in every library", async ({ page }) => {
  const toast = rtl(toastScenarios, "created");
  for (const framework of ["react", ...comparedIn(toast)] as Framework[]) {
    await run(page, framework, toast);
    // `bottom-end` is the bottom left under rtl.
    const box = await page.evaluate(() => {
      const root = document.querySelector('[data-scope="toast"][data-part="root"]')!;
      const r = root.getBoundingClientRect();
      return {
        left: r.left,
        right: r.right,
        bottom: r.bottom,
        width: window.innerWidth,
        height: window.innerHeight,
      };
    });
    expect(box.right, `${framework}: the toast sits in the left half`).toBeLessThan(
      box.width / 2 + 1,
    );
    expect(box.bottom, `${framework}: the toast sits in the bottom half`).toBeGreaterThan(
      box.height / 2,
    );
  }
});

// A chart's plot is not mirrored, so its SVG keeps left-to-right text anchors.
// Inherited right to left, they swapped sides, and a reference label ran some
// 55px off the plot in all four libraries at once, which no comparison sees.
test("rtl: a chart's labels stay inside its plot in every library", async ({ page }) => {
  const charts = [
    rtl(candlestickScenarios, "references, falls hidden, drawn"),
    rtl(treemapScenarios, "drawn"),
  ];
  for (const chart of charts) {
    for (const framework of ["react", ...comparedIn(chart)] as Framework[]) {
      await run(page, framework, chart);
      const outside = await page.evaluate(() => {
        const plot = document.querySelector(".chart__plot")!.getBoundingClientRect();
        return [...document.querySelectorAll(".chart__plot svg text")]
          .map((text) => ({ text: text.textContent ?? "", box: text.getBoundingClientRect() }))
          .filter(({ box }) => box.width > 0)
          .filter(({ box }) => box.left < plot.left - 1 || box.right > plot.right + 1)
          .map(({ text }) => text);
      });
      expect(outside, `${framework}: ${chart.name}: labels outside the plot`).toEqual([]);
    }
  }
});

/**
 * The stylesheets read the direction from the nearest `dir` attribute, through
 * `--direction-sign` (core's base.css), and never from `:dir()`: Lightning CSS,
 * which Vite 8 minifies with, rewrites `:dir(rtl)` in an app's build into a list
 * of `:lang()`s, so mirrored icons followed the page's language (#287). This
 * page is served unminified, so it can't see that rewrite (stylelint bans
 * `:dir()` instead); what it holds is the replacement's behaviour. A page
 * that says `dir="ltr" lang="ar"` reads left to right, and a `dir` island reads
 * its own way inside a page that reads the other.
 *
 * The rules are the four libraries' shared stylesheets, so one page built from
 * them reads every rule at once; the libraries' own half, which glyphs carry
 * `icon--mirror` and which edge is `start`, is what the rtl tests above mount.
 * Filtered by nothing, like them.
 */
const DIRECTIONS = [
  { name: "ltr", html: {}, island: null, rtl: false },
  { name: "rtl", html: { dir: "rtl" }, island: null, rtl: true },
  { name: 'dir="ltr" lang="ar"', html: { dir: "ltr", lang: "ar" }, island: null, rtl: false },
  { name: "an ltr island in an rtl page", html: { dir: "rtl" }, island: "ltr", rtl: false },
  { name: "an rtl island in an ltr page", html: { dir: "ltr" }, island: "rtl", rtl: true },
] as const;

type Direction = (typeof DIRECTIONS)[number];

/** Sets the page's `dir` and `lang`, and the island's `dir`, on `<html>` and an island element. */
const setDirection = (page: Page, direction: Direction, island: string) =>
  page.evaluate(
    ({ html, islandDir, island }) => {
      const root = document.documentElement;
      root.removeAttribute("dir");
      root.removeAttribute("lang");
      for (const [name, value] of Object.entries(html)) root.setAttribute(name, value);
      const element = document.querySelector(island)!;
      if (islandDir) element.setAttribute("dir", islandDir);
      else element.removeAttribute("dir");
    },
    { html: direction.html as Record<string, string>, islandDir: direction.island, island },
  );

/**
 * Every rule that flips with the direction, read in one page built from the
 * published stylesheets: each must differ between ltr and rtl, and follow `dir`
 * in the three mixed cases. Animations are paused on their first frame, or
 * halfway for a closing Sheet, whose slide has no first-frame transform.
 */
const DIRECTION_PROBES = `
<div id="island">
  <span id="icon" class="icon icon--mirror"><svg width="16" height="16"></svg></span>
  <div id="calendar-lo" class="calendar__day" data-range-lo></div>
  <div id="calendar-hi" class="calendar__day" data-range-hi></div>
  <span class="marker marker--pending"><span id="marker" class="marker__label">Working</span></span>
  <div class="trace-step trace-step--running"><span id="trace" class="trace-step__title">Step</span></div>
  <div class="marquee">
    <div id="marquee-start" class="marquee__edge" data-side="start"></div>
    <div id="marquee-end" class="marquee__edge" data-side="end"></div>
  </div>
  <div class="progress" style="width: 200px">
    <div class="progress__track"><div id="progress" class="progress__indicator" data-state="indeterminate"></div></div>
  </div>
  <div id="sheet-start" class="sheet__popup sheet__popup--start" data-state="open"></div>
  <div id="sheet-end" class="sheet__popup sheet__popup--end" data-state="open"></div>
  <div id="sheet-start-closing" class="sheet__popup sheet__popup--start halfway" data-state="closed"></div>
  <div id="sheet-end-closing" class="sheet__popup sheet__popup--end halfway" data-state="closed"></div>
  <div id="skeleton" class="skeleton skeleton--animated" style="width: 100px; height: 10px"></div>
  <div id="tree" class="tree-view__branch-indicator" data-state="open"></div>
  <table><tr>
    <th id="drop-before" class="data-table__head-cell" data-drop="before">a</th>
    <th id="drop-after" class="data-table__head-cell" data-drop="after">b</th>
    <td id="sticky-left" class="data-table__cell data-table__cell--sticky data-table__cell--sticky-left-edge">c</td>
    <td id="sticky-right" class="data-table__cell data-table__cell--sticky data-table__cell--sticky-right-edge">d</td>
  </tr></table>
  <div id="settings" class="data-table__settings">s</div>
  <div id="selection" class="data-table__selection-bar">selected</div>
  <div class="block-changelog">
    <a class="block-changelog__change-link"><span id="changelog" class="icon"><svg width="16" height="16"></svg></span></a>
  </div>
  <div class="block-chat-panel">
    <button class="block-chat-panel__back" style="display: inline-flex"><span id="chat-back" class="icon"><svg width="16" height="16"></svg></span></button>
  </div>
</div>`;

const PROBED: Record<string, string[]> = {
  icon: ["transform"],
  "calendar-lo": ["backgroundImage"],
  "calendar-hi": ["backgroundImage"],
  marker: ["backgroundPosition"],
  trace: ["backgroundPosition"],
  "marquee-start": ["backgroundImage"],
  "marquee-end": ["backgroundImage"],
  progress: ["transform"],
  "sheet-start": ["transform"],
  "sheet-end": ["transform"],
  "sheet-start-closing": ["transform"],
  "sheet-end-closing": ["transform"],
  "skeleton::after": ["transform"],
  tree: ["rotate"],
  "drop-before": ["boxShadow"],
  "drop-after": ["boxShadow"],
  "sticky-left": ["boxShadow", "borderLeftWidth", "borderRightWidth"],
  "sticky-right": ["boxShadow", "borderLeftWidth", "borderRightWidth"],
  settings: ["boxShadow", "clipPath"],
  selection: ["transform"],
  changelog: ["transform"],
  "chat-back": ["transform"],
};

test("rtl: every stylesheet rule that flips follows the nearest dir attribute", async ({
  page,
}) => {
  const css = [
    "@ui-organized/tokens/variables.css",
    "@ui-organized/core/styles.css",
    "@ui-organized/table-core/styles.css",
    "@ui-organized/blocks-core/styles.css",
  ]
    .map((sheet) => readFileSync(require.resolve(sheet), "utf8"))
    .join("\n");
  const pause = `*, *::before, *::after { animation-play-state: paused !important;
    animation-delay: 0s !important; transition: none !important; }`;
  await page.setContent(
    `<!doctype html><html><head><style>${css}</style><style>${pause}</style></head>` +
      `<body>${DIRECTION_PROBES}</body></html>`,
  );
  await page.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>(".halfway")) {
      const seconds = parseFloat(getComputedStyle(element).animationDuration);
      element.style.setProperty("animation-delay", `${-seconds / 2}s`, "important");
    }
  });

  const read = new Map<string, Record<string, string>>();
  for (const direction of DIRECTIONS) {
    await setDirection(page, direction, "#island");
    read.set(
      direction.name,
      await page.evaluate((probed) => {
        const values: Record<string, string> = {};
        for (const [probe, properties] of Object.entries(probed)) {
          const [id = "", pseudo] = probe.split("::");
          const style = getComputedStyle(
            document.getElementById(id)!,
            pseudo ? `::${pseudo}` : null,
          ) as unknown as Record<string, string>;
          for (const property of properties) values[`${probe} ${property}`] = style[property] ?? "";
        }
        return values;
      }, PROBED),
    );
  }

  const ltr = read.get("ltr")!;
  const rtl = read.get("rtl")!;
  for (const key of Object.keys(ltr)) {
    expect.soft(rtl[key], `${key} turns round under dir="rtl"`).not.toBe(ltr[key]);
    for (const direction of DIRECTIONS) {
      expect
        .soft(read.get(direction.name)![key], `${key} under ${direction.name}`)
        .toBe(direction.rtl ? rtl[key] : ltr[key]);
    }
  }
  expect(rtl["icon transform"]).toBe("matrix(-1, 0, 0, 1, 0, 0)");
});

/**
 * A part's border stays inside the size it is given on a page with no
 * `box-sizing` reset, which is what these pages are (harness.css sets none,
 * and neither does Storybook; the docs site does). `box-sizing` is a computed
 * style, so the contract comparison cannot see it.
 *
 * Four parts shipped without it (#230): bordered Accordion, SignaturePad and
 * Calendar's card each came out 2px wider than the container they fill, and
 * FloatingPanel 2px wider and taller than the `--width` and `--height` zag
 * drags and resizes it by. stylelint's `ui-organized/box-sizing-explicit`
 * holds every stylesheet to the rule; this measures the four that broke it.
 *
 * Imported directly and filtered by nothing, like the stacking tests, so it
 * runs on every run.
 */
const named = (scenarios: BrowserScenario[], name: string): BrowserScenario => {
  const scenario = scenarios.find((s) => s.name === name);
  if (!scenario) throw new Error(`no scenario named "${name}"`);
  return scenario;
};

const CONTAINED = [
  { scenario: named(accordionScenarios, "variant/bordered"), part: ".accordion" },
  { scenario: named(signaturePadScenarios, "default"), part: ".signature-pad__control" },
  // At 300px the container is narrower than the calendar, so `max-width` holds it.
  { scenario: named(calendarScenarios, "presets, card"), part: ".calendar-panel" },
  { scenario: named(floatingPanelScenarios, "default open"), part: ".floating-panel__content" },
];

/** What is wrong with `part`'s size, measured in the page, as messages. */
function containmentProblems(part: string): string[] {
  // Without this, a reset added to harness.css would pass the test vacuously.
  const fresh = document.body.appendChild(document.createElement("div"));
  const reset = getComputedStyle(fresh).boxSizing !== "content-box";
  fresh.remove();
  if (reset) return ["the page resets box-sizing, so this measures nothing"];

  const mount = document.getElementById("mount")!;
  mount.style.width = "300px";
  const el = document.querySelector<HTMLElement>(part);
  if (!el || el.hidden) return [`${part} is not showing`];
  const { width, height } = el.getBoundingClientRect();
  const positioner = el.closest<HTMLElement>('[data-part="positioner"]');
  if (!positioner) {
    return Math.abs(width - mount.clientWidth) <= 0.5
      ? []
      : [`${part} is ${width}px wide in a ${mount.clientWidth}px container`];
  }
  const style = getComputedStyle(positioner);
  const size = {
    width: parseFloat(style.getPropertyValue("--width")),
    height: parseFloat(style.getPropertyValue("--height")),
  };
  return Math.abs(width - size.width) <= 0.5 && Math.abs(height - size.height) <= 0.5
    ? []
    : [`${part} is ${width}×${height}px where zag sizes it ${size.width}×${size.height}px`];
}

for (const { scenario, part } of CONTAINED) {
  test(`${scenario.component}'s border stays inside its size without a page reset, in every library`, async ({
    page,
  }) => {
    for (const framework of renderedIn(scenario)) {
      await mountScenario(page, framework, scenario);
      // Polled, because zag sizes a panel a frame after it opens.
      await expect
        .poll(() => page.evaluate(containmentProblems, part), {
          message: `${framework}: ${scenario.component} / ${scenario.name}`,
          timeout: 5_000,
        })
        .toEqual([]);
    }
  });
}

/**
 * Where a tour is drawn over a page taller than the window, which no attribute
 * records: the spotlight over its target, the card beside it on the side it
 * reports, the target usable through the cutout, and the rest of the window
 * dimmed, before and after a step scrolls the page.
 *
 * Two findings from consumer testing, both invisible to the contract. In React,
 * Svelte and Vue the backdrop is absolutely positioned with `inset: 0`, which
 * spans only the first window of the page, so a step that scrolled to a target
 * further down left the screen undimmed. Angular placed no card at all: every
 * step was centred, and the spotlight never left the top-left corner.
 *
 * Then the last step's default row ends with Done, which closes the tour; it
 * used to end on a disabled Next.
 *
 * Imported nowhere else and filtered by nothing, like the stacking tests, so it
 * runs on every run.
 */
const TOUR_ANCHORED: BrowserScenario = {
  component: "TourAnchored",
  name: "anchored",
  props: {},
  steps: [
    { do: "click", target: "#start" },
    { do: "wait", target: '[data-scope="tour"][data-part="content"][data-step="first"]' },
  ],
  regions: [],
};

interface TourGeometry {
  side: string | null;
  target: DOMRect;
  spotlight: DOMRect | null;
  card: DOMRect;
  viewport: { width: number; height: number };
  /** What a press lands on at the card's centre, the target's, and two window corners. */
  hits: { card: boolean; target: boolean; corners: boolean[] };
}

/** Measured in the page; `null` while any of the parts is missing. */
function tourGeometry(targetId: string): TourGeometry | null {
  const part = (name: string) =>
    document.querySelector<HTMLElement>(`[data-scope="tour"][data-part="${name}"]`);
  const target = document.getElementById(targetId);
  const content = part("content");
  const spotlight = part("spotlight");
  const backdrop = part("backdrop");
  if (!target || !content || !backdrop || content.hidden) return null;
  const rect = (el: Element) => el.getBoundingClientRect().toJSON() as DOMRect;
  const at = (x: number, y: number) => document.elementFromPoint(x, y);
  const centre = (r: DOMRect) => at(r.x + r.width / 2, r.y + r.height / 2);
  const card = rect(content);
  const box = rect(target);
  const w = window.innerWidth;
  const h = window.innerHeight;
  return {
    side: content.getAttribute("data-side"),
    target: box,
    spotlight: spotlight && !spotlight.hidden ? rect(spotlight) : null,
    card,
    viewport: { width: w, height: h },
    hits: {
      card: content.contains(centre(card)),
      target: target.contains(centre(box)),
      corners: [at(4, 4), at(w - 4, h - 4)].map((hit) => hit === backdrop),
    },
  };
}

/** Every way `geometry` can be wrong for a step placed on `side`, as messages. */
function tourProblems(geometry: TourGeometry, side: "top" | "bottom"): string[] {
  const { target, spotlight, card, viewport, hits } = geometry;
  const problems: string[] = [];
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  if (!spotlight) problems.push("no spotlight");
  else if (
    !near(spotlight.x, target.x - 10) ||
    !near(spotlight.y, target.y - 10) ||
    !near(spotlight.width, target.width + 20) ||
    !near(spotlight.height, target.height + 20)
  )
    problems.push(`spotlight ${JSON.stringify(spotlight)} is not over ${JSON.stringify(target)}`);
  // zag's own scroll stops at the target's edge, which left the spotlight's
  // outer 10px past the window's.
  if (
    spotlight &&
    (spotlight.x < -1 ||
      spotlight.y < -1 ||
      spotlight.x + spotlight.width > viewport.width + 1 ||
      spotlight.y + spotlight.height > viewport.height + 1)
  )
    problems.push(`the spotlight ${JSON.stringify(spotlight)} runs past the window`);
  if (geometry.side !== side) problems.push(`data-side is ${geometry.side}, not ${side}`);
  if (spotlight) {
    const gap = side === "bottom" ? card.y - (spotlight.y + spotlight.height) : spotlight.y - (card.y + card.height);
    if (gap < -1 || gap > 40) problems.push(`the card is ${gap}px from the spotlight's ${side}`);
    if (card.x >= spotlight.x + spotlight.width || card.x + card.width <= spotlight.x)
      problems.push("the card is not beside the target");
  }
  if (card.y < -1 || card.y + card.height > viewport.height + 1) problems.push("the card is off screen");
  if (!hits.card) problems.push("the card's centre is covered");
  if (!hits.target) problems.push("the target cannot be pressed through the cutout");
  if (!hits.corners.every(Boolean)) problems.push(`the window is not dimmed at its corners: ${hits.corners}`);
  return problems;
}

test("a tour follows its target down a long page in every library", async ({ page }) => {
  const content = page.locator('[data-scope="tour"][data-part="content"]');
  /**
   * Re-measured until the geometry is right or time runs out, because zag
   * places the card a frame after the step shows and Angular after its own
   * measure; a card still moving on the first read is not a failure.
   */
  const settle = async (framework: Framework, targetId: string, side: "top" | "bottom") => {
    let problems = ["never showed"];
    const deadline = Date.now() + 5_000;
    while (Date.now() < deadline) {
      const geometry = await page.evaluate(tourGeometry, targetId);
      problems = geometry ? tourProblems(geometry, side) : ["never showed"];
      if (problems.length === 0) break;
      await page.waitForTimeout(100);
    }
    expect.soft(problems, `${framework}: ${targetId}`).toEqual([]);
  };

  // Not through `run()`, so armed here.
  await recordWindowErrors(page);
  for (const framework of FRAMEWORKS) {
    await mountScenario(page, framework, TOUR_ANCHORED);
    await settle(framework, "tour-first", "bottom");

    await content.getByRole("button", { name: "Next", exact: true }).click();
    await page.locator('[data-scope="tour"][data-part="content"][data-step="second"]').waitFor();
    expect
      .soft(
        await page.evaluate(() => window.scrollY),
        `${framework}: stepping to the second target scrolls the page`,
      )
      .toBeGreaterThan(1000);
    await settle(framework, "tour-second", "top");

    // Back up the page, and down again: each way, the scroll leaves the
    // spotlight inside the window.
    await content.getByRole("button", { name: "Back", exact: true }).click();
    await page.locator('[data-scope="tour"][data-part="content"][data-step="first"]').waitFor();
    await settle(framework, "tour-first", "bottom");
    await content.getByRole("button", { name: "Next", exact: true }).click();
    await page.locator('[data-scope="tour"][data-part="content"][data-step="second"]').waitFor();
    await settle(framework, "tour-second", "top");

    const done = content.getByRole("button", { name: "Done", exact: true });
    await expect.soft(done, `${framework}: the last step ends with Done`).toBeEnabled();
    if (await done.isVisible()) {
      await done.click();
      await expect.soft(content, `${framework}: Done closes the tour`).toBeHidden();
    }
    expect.soft(await windowErrors(page), `${framework}: the tour raised an error`).toEqual([]);
  }
});

/**
 * Tabs on a phone (#231): nine tabs in a 320px window.
 *
 * At 1280px the same scenario fits, and the loop above already holds the four
 * to a header with no `data-overflowing` and both scroll buttons `hidden`.
 * Here the list is wider than the header, so it scrolls, and what matters is
 * geometry no attribute records: the page itself does not scroll sideways, the
 * selected tab was scrolled into view on mount, the buttons are big enough to
 * press, pressing the end one moves the list toward its end without taking
 * focus, the start one brings it all the way back, and an arrow key onto a tab
 * half out of view shows it whole. Right to left as well, where the end is on
 * the left and `scrollLeft` counts down from 0.
 *
 * Taken from `SCENARIOS`, so it follows `QUALITY_COMPONENTS` like the loop
 * above: registered when Tabs is in the run, absent when it is not.
 */
const TABS_MANY = SCENARIOS.find((s) => s.component === "Tabs" && s.name === "many tabs");

interface TabsGeometry {
  overflowing: boolean;
  /** How far the page itself scrolls sideways. */
  pageOverflow: number;
  /** The list's scroll distance from its start edge, whatever the direction. */
  scrolled: number;
  /** The selected tab lies wholly inside the part of the list that shows. */
  selectedShows: boolean;
  buttons: {
    direction: string | null;
    hidden: boolean;
    disabled: boolean;
    ariaHidden: string | null;
    tabIndex: number;
    width: number;
    height: number;
    /** Which side of the list it sits on. */
    side: "left" | "right" | "over";
  }[];
  /** The focused tab's value, or the class of whatever else in the mount has focus. */
  focused: string;
}

function tabsGeometry(): TabsGeometry {
  const header = document.querySelector<HTMLElement>("#mount .tabs__header");
  const list = document.querySelector<HTMLElement>("#mount .tabs__list");
  if (!header || !list) throw new Error("no .tabs__header with a .tabs__list in it");
  const rtl = getComputedStyle(list).direction === "rtl";
  const box = list.getBoundingClientRect();
  const selected = list.querySelector('[aria-selected="true"]')?.getBoundingClientRect();
  const active = document.activeElement;
  return {
    overflowing: header.hasAttribute("data-overflowing"),
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    scrolled: rtl ? -list.scrollLeft : list.scrollLeft,
    selectedShows: !!selected && selected.left >= box.left - 1 && selected.right <= box.right + 1,
    buttons: [...header.querySelectorAll<HTMLButtonElement>(".tabs__scroll-button")].map((b) => {
      const r = b.getBoundingClientRect();
      return {
        direction: b.getAttribute("data-direction"),
        hidden: b.hidden,
        disabled: b.disabled,
        ariaHidden: b.getAttribute("aria-hidden"),
        tabIndex: b.tabIndex,
        width: r.width,
        height: r.height,
        side: r.right <= box.left + 0.5 ? "left" : r.left >= box.right - 0.5 ? "right" : "over",
      };
    }),
    focused: active?.closest("#mount")
      ? (active.getAttribute("data-value") ?? active.className)
      : "outside",
  };
}

/**
 * Resolves once the list has held still for a few frames: a smooth scroll has
 * landed, and anything that runs after the scroll's last event has had its go.
 * Gives up after two seconds of motion, so the assertion after it reports where
 * the list got to.
 */
function tabsListAtRest(): Promise<void> {
  const list = document.querySelector<HTMLElement>("#mount .tabs__list");
  if (!list) throw new Error("no .tabs__list in #mount");
  return new Promise((resolve) => {
    let last = list.scrollLeft;
    let still = 0;
    let frames = 0;
    const check = () => {
      if (list.scrollLeft !== last) {
        last = list.scrollLeft;
        still = 0;
      } else if (++still >= 6) return resolve();
      if (++frames >= 120) return resolve();
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
}

if (TABS_MANY) {
  for (const dir of [undefined, "rtl"] as const) {
    const scenario: BrowserScenario = { ...TABS_MANY, ...(dir ? { dir } : {}) };
    test(`Tabs at 320px: the list scrolls between two buttons${dir ? ", rtl" : ""}`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: 320, height: 640 });
      const captured = {} as Record<Framework, Capture>;
      for (const framework of ["react", ...comparedIn(scenario)] as Framework[]) {
        captured[framework] = await run(page, framework, scenario);

        const mounted = await page.evaluate(tabsGeometry);
        expect.soft(mounted.overflowing, `${framework}: the header says it overflows`).toBe(true);
        expect
          .soft(mounted.pageOverflow, `${framework}: the page scrolls sideways`)
          .toBeLessThanOrEqual(0);
        expect.soft(mounted.selectedShows, `${framework}: the selected tab is in view`).toBe(true);
        expect
          .soft(
            mounted.buttons.map(({ direction, hidden, ariaHidden, tabIndex, side }) => ({
              direction,
              hidden,
              ariaHidden,
              tabIndex,
              side,
            })),
            `${framework}: a pointer-only button at each end, beside the list`,
          )
          .toEqual([
            {
              direction: "start",
              hidden: false,
              ariaHidden: "true",
              tabIndex: -1,
              side: dir ? "right" : "left",
            },
            {
              direction: "end",
              hidden: false,
              ariaHidden: "true",
              tabIndex: -1,
              side: dir ? "left" : "right",
            },
          ]);
        for (const button of mounted.buttons) {
          // WCAG 2.5.8, target size (minimum).
          expect
            .soft(button.width, `${framework}: ${button.direction} button width`)
            .toBeGreaterThanOrEqual(24);
          expect
            .soft(button.height, `${framework}: ${button.direction} button height`)
            .toBeGreaterThanOrEqual(24);
        }

        // The eighth of nine tabs is in view, so there is more to see both ways.
        const end = page.locator('#mount .tabs__scroll-button[data-direction="end"]');
        await expect.soft(end, `${framework}: the end button can be pressed`).toBeEnabled();
        await page.locator('#mount .tabs__tab[aria-selected="true"]').focus();
        await end.click();
        await page
          .waitForFunction(
            (before) => {
              const list = document.querySelector<HTMLElement>("#mount .tabs__list")!;
              const rtl = getComputedStyle(list).direction === "rtl";
              return (rtl ? -list.scrollLeft : list.scrollLeft) > before + 1;
            },
            mounted.scrolled,
            { timeout: 5_000 },
          )
          .catch(() => {
            throw new Error(`${framework}: pressing the end button did not scroll toward the end`);
          });
        // Smooth, so wait for it to land: at the end, the end button bows out.
        await expect
          .soft(end, `${framework}: at the end, the end button is disabled`)
          .toBeDisabled({ timeout: 5_000 });
        // The button is out of the tab order and hidden from assistive tech, so a
        // press on it must leave focus where it was.
        const pressed = await page.evaluate(tabsGeometry);
        expect.soft(pressed.focused, `${framework}: the press moved focus`).toBe("t8");
        expect
          .soft(pressed.pageOverflow, `${framework}: the page scrolls sideways`)
          .toBeLessThanOrEqual(0);

        // Back to the first tab (#376). The start button walks the list to its
        // start, and it stays there with the selected tab out of view. Svelte
        // and Angular brought the selected tab back into view each time the
        // list reached either end, so it jumped away from the first tab.
        const start = page.locator('#mount .tabs__scroll-button[data-direction="start"]');
        for (let press = 0; press < 10 && (await start.isEnabled()); press++) {
          await start.click();
          await page.evaluate(tabsListAtRest);
        }
        await page.evaluate(tabsListAtRest);
        const back = await page.evaluate(tabsGeometry);
        expect
          .soft(back.scrolled, `${framework}: the start button brings back the first tab`)
          .toBeLessThanOrEqual(1);
        await expect
          .soft(start, `${framework}: at the start, the start button is disabled`)
          .toBeDisabled();

        // An arrow key onto a tab half past the end edge brings it whole into
        // view (#377). WebKit dropped the smooth scroll that does it when it
        // started inside `focusin`, so it waits a frame. This gate runs
        // Chromium, which never dropped it; here it holds that the scroll a
        // frame later still lands.
        await page.evaluate(() => {
          const list = document.querySelector<HTMLElement>("#mount .tabs__list")!;
          const last = list.querySelector<HTMLElement>('[data-value="t9"]')!;
          const to = list.scrollWidth - list.clientWidth - last.offsetWidth / 2;
          list.scrollLeft = getComputedStyle(list).direction === "rtl" ? -to : to;
        });
        await page.evaluate(tabsListAtRest);
        await page.keyboard.press(dir ? "ArrowLeft" : "ArrowRight");
        await expect
          .soft(page.locator('#mount .tabs__tab[data-value="t9"]'), `${framework}: the arrow key`)
          .toHaveAttribute("aria-selected", "true");
        await page.evaluate(tabsListAtRest);
        const arrowed = await page.evaluate(tabsGeometry);
        expect.soft(arrowed.focused, `${framework}: focus after the arrow key`).toBe("t9");
        expect
          .soft(arrowed.selectedShows, `${framework}: the last tab shows whole after the arrow key`)
          .toBe(true);
      }

      // And the same markup in all four while it overflows.
      const shape = (html: string) => contractOf(html, "#mount");
      const expected = shape(captured.react.html);
      expect(expected.length, "#mount matched nothing in the React output").toBeGreaterThan(0);
      for (const framework of comparedIn(scenario)) {
        expect
          .soft(shape(captured[framework].html), `${framework} / #mount at 320px`)
          .toEqual(expected);
      }
    });
  }
}

/**
 * Where a sidebar's links go, which the contract cannot see: it compares the
 * tag and the ARIA and data attributes, not `href`. A NavItem or NavSubItem
 * given an `href` is an `<a>`, so a reader can open the page in a new tab or
 * copy its address; disabled, it keeps the tag and loses the `href`. Angular's
 * sub-items reach the link through data, and its unit test runs under JIT,
 * which cannot bind the `href` input, so this is where that path is checked.
 *
 * Imported nowhere else and filtered by nothing, like the stacking tests, so it
 * runs on every run.
 */
const SIDEBAR_LINKS: BrowserScenario[] = [
  {
    component: "Navigation",
    name: "links",
    props: {
      homeProps: { href: "/" },
      itemProps: { defaultExpanded: true, href: "/reports" },
      subLinks: true,
    },
    steps: [],
    regions: [],
  },
  {
    component: "Navigation",
    name: "collapsed item links",
    props: { defaultCollapsed: true, itemProps: { href: "/reports" } },
    steps: [],
    regions: [],
  },
  {
    component: "Navigation",
    name: "disabled link",
    props: { homeProps: { href: "/", disabled: true } },
    steps: [],
    regions: [],
  },
];

function sidebarLinks(): string[] {
  return [...document.querySelectorAll("#mount .nav-item__trigger, #mount .nav-sub-item")].map(
    (row) => `${row.tagName.toLowerCase()} ${row.getAttribute("href") ?? "(no href)"}`,
  );
}

test("sidebar links carry their href in every library", async ({ page }) => {
  // Twelve mounts (three scenarios in four libraries): past 20s on a busy shard.
  test.setTimeout(90_000);
  const expected: Record<string, string[]> = {
    links: ["a /", "button (no href)", "a /reports/weekly", "a /reports/monthly"],
    "collapsed item links": ["button (no href)", "a /reports"],
    // A closed sub-list is still rendered, hidden by its stylesheet.
    "disabled link": ["a (no href)", "button (no href)", "button (no href)", "button (no href)"],
  };
  for (const scenario of SIDEBAR_LINKS) {
    for (const framework of FRAMEWORKS) {
      await mountScenario(page, framework, scenario);
      expect
        .soft(await page.evaluate(sidebarLinks), `${framework}: ${scenario.name}`)
        .toEqual(expected[scenario.name]);
    }
  }
});

/**
 * Windows high contrast, which no attribute records either (#227).
 *
 * Under `forced-colors: active` the browser repaints every background in
 * Canvas, the page's own background. A part drawn by its background alone (a
 * progress fill, a carousel dot, a switch, a radio's dot, a colour swatch)
 * then vanishes, in all four libraries at once, since all four draw it from
 * the same stylesheet. Each part named here has to stay painted against what
 * is behind it: by a background that differs from its backdrop's, a surviving
 * background image, a border or an outline. A swatch has to keep its own
 * colour, since that colour is the whole of what it shows, and a label on a
 * Highlight fill has to escape the Canvas backplate forced text is drawn on.
 *
 * Taken from `SCENARIOS`, so a run narrowed to other components registers none
 * of these and reports them as untested rather than passed. A scenario renamed
 * out from under its check fails instead of silently dropping it.
 */
interface ForcedColorsCheck {
  component: string;
  scenario: string;
  /** Selectors, optionally ending `::before` or `::after`. Each must match. */
  painted: string[];
  /** Painted parts that need a fill, where an edge alone could be lost. */
  filled?: string[];
  /**
   * Parts that must opt out of forcing: a swatch, whose colour is its content,
   * and text on a Highlight fill, which would otherwise sit on the Canvas
   * backplate the browser lays under forced text, invisible in HighlightText.
   */
  unforced?: string[];
  /** Libraries the scenario skips for a DOM difference that has no bearing on paint. */
  alsoIn?: Framework[];
}

const FORCED_COLORS: ForcedColorsCheck[] = [
  {
    component: "Progress",
    scenario: "at 40",
    painted: [".progress__track", ".progress__indicator"],
  },
  { component: "Meter", scenario: "default", painted: [".meter__track", ".meter__indicator"] },
  {
    component: "Carousel",
    scenario: "default",
    painted: [".carousel__indicator::before", ".carousel__indicator[data-current]::before"],
  },
  // A state is a shape (#381): a bar drawn by `::before` at its height, or an
  // empty outline, solid for an outage and dashed for maintenance.
  {
    component: "ServiceStatus",
    scenario: "every state",
    painted: [
      ".block-service-status__tick:not(.block-service-status__tick--major-outage, .block-service-status__tick--maintenance)::before",
      ".block-service-status__swatch:not(.block-service-status__swatch--major-outage, .block-service-status__swatch--maintenance)::before",
      ".block-service-status__tick:is(.block-service-status__tick--major-outage, .block-service-status__tick--maintenance)",
      ".block-service-status__swatch:is(.block-service-status__swatch--major-outage, .block-service-status__swatch--maintenance)",
    ],
    filled: [
      ".block-service-status__tick:not(.block-service-status__tick--major-outage, .block-service-status__tick--maintenance)::before",
      ".block-service-status__swatch:not(.block-service-status__swatch--major-outage, .block-service-status__swatch--maintenance)::before",
    ],
  },
  {
    component: "AngleSlider",
    scenario: "default value",
    painted: [".angle-slider__control::before", ".angle-slider__thumb::before"],
  },
  // The handles sit on a photograph, where a 1px edge alone can disappear.
  {
    component: "ImageCropper",
    scenario: "default",
    painted: [".image-cropper__handle::after"],
    filled: [".image-cropper__handle::after"],
  },
  {
    component: "DataTable",
    scenario: "the column settings drawer opened",
    painted: [".data-table__resize-handle::after"],
  },
  {
    component: "ColorPicker",
    scenario: "opened by clicking the trigger",
    painted: [".color-picker__swatch", ".color-picker__value-swatch"],
    unforced: [".color-picker__swatch", ".color-picker__value-swatch"],
    // Skipped for Ark Vue's swatch group, which lacks its role; it paints the same.
    alsoIn: ["vue"],
  },
  { component: "Switch", scenario: "default", painted: [".switch__track", ".switch__thumb"] },
  { component: "Switch", scenario: "checked", painted: [".switch__track", ".switch__thumb"] },
  {
    component: "RadioGroup",
    scenario: "selected",
    painted: ['.radio-item__control[data-state="checked"] .radio-item__indicator'],
  },
  {
    component: "Range",
    scenario: "default value",
    painted: [".range__track", ".range__indicator", ".range__thumb"],
  },
  {
    component: "Checkbox",
    scenario: "indeterminate",
    painted: [".checkbox__indicator--indeterminate"],
  },
  {
    component: "SegmentedControl",
    scenario: "selected",
    painted: [".segmented__indicator"],
    unforced: ['.segmented__item[data-state="checked"] .segmented__item-text'],
  },
  {
    component: "Steps",
    scenario: "current step",
    painted: [
      ".steps__trigger[data-complete] .steps__indicator",
      ".steps__trigger[data-current] .steps__indicator",
      ".steps__trigger[data-incomplete] .steps__indicator",
      ".steps__separator:not([hidden])",
    ],
    unforced: [
      ".steps__trigger[data-complete] .steps__indicator",
      ".steps__trigger[data-current] .steps__indicator",
    ],
  },
  { component: "Steps", scenario: "variant/dotted", painted: [".steps__indicator"] },
  { component: "ScrollArea", scenario: "measured", painted: [".scroll-area__thumb"] },
  { component: "Splitter", scenario: "default", painted: [".splitter__trigger"] },
  { component: "Drawer", scenario: "open", painted: [".drawer__grabber-indicator"] },
  { component: "Input", scenario: "required", painted: [".field__required"] },
];

/** Run in the page: every named part that is not painted, with why. */
function unpainted({
  painted,
  filled,
  unforced,
}: {
  painted: string[];
  filled: string[];
  unforced: string[];
}): string[] {
  const probe = document.createElement("div");
  probe.style.backgroundColor = "Canvas";
  document.body.append(probe);
  const canvas = getComputedStyle(probe).backgroundColor;
  probe.remove();

  const channels = (color: string) => {
    const [r = 0, g = 0, b = 0, a = 1] = (color.match(/[\d.]+/g) ?? []).map(Number);
    return { rgb: `${r},${g},${b}`, alpha: color.startsWith("rgba") ? a : 1 };
  };
  /** The first opaque background at or above `el`, else the page's Canvas. */
  const backdrop = (el: Element | null): string => {
    for (let node = el; node; node = node.parentElement) {
      const { rgb, alpha } = channels(getComputedStyle(node).backgroundColor);
      if (alpha > 0.5) return rgb;
    }
    return channels(canvas).rgb;
  };
  const shows = (color: string, behind: string) => {
    const { rgb, alpha } = channels(color);
    return alpha > 0.15 && rgb !== behind;
  };

  const failures: string[] = [];
  const parts = (selector: string) => {
    const [, base = selector, pseudo] = selector.match(/^(.*?)(::before|::after)?$/) ?? [];
    const found = [...document.querySelectorAll(base)].map((el) => ({ el, pseudo }));
    // Pseudo-elements a rule switches off (`content: none`) are not drawn at all.
    const drawn = found.filter(({ el, pseudo }) => {
      if (!pseudo) return true;
      const style = getComputedStyle(el, pseudo);
      return style.content !== "none" && style.display !== "none";
    });
    if (!drawn.length) failures.push(`${selector}: matched nothing`);
    return drawn;
  };

  for (const selector of painted) {
    for (const { el, pseudo } of parts(selector)) {
      const style = getComputedStyle(el, pseudo ?? null);
      // A pseudo-element sits on its element; an element on its parent.
      const behind = backdrop(pseudo ? el : el.parentElement);
      const edges = ["top", "right", "bottom", "left"].some(
        (side) =>
          parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0 &&
          !["none", "hidden"].includes(style.getPropertyValue(`border-${side}-style`)) &&
          shows(style.getPropertyValue(`border-${side}-color`), behind),
      );
      const outline =
        style.outlineStyle !== "none" &&
        parseFloat(style.outlineWidth) > 0 &&
        shows(style.outlineColor, behind);
      const fill = shows(style.backgroundColor, behind) || style.backgroundImage !== "none";
      if (!fill && (filled.includes(selector) || (!edges && !outline))) {
        failures.push(`${selector}: painted ${style.backgroundColor} on ${behind}`);
      }
    }
  }
  for (const selector of unforced) {
    for (const { el, pseudo } of parts(selector)) {
      const adjust = getComputedStyle(el, pseudo ?? null).forcedColorAdjust;
      if (adjust !== "none") failures.push(`${selector}: forced-color-adjust is ${adjust}`);
    }
  }
  return failures;
}

for (const check of FORCED_COLORS) {
  const ofComponent = SCENARIOS.filter((s) => s.component === check.component);
  // Narrowed away by QUALITY_COMPONENTS: register nothing, so it reports none.
  if (!ofComponent.length) continue;
  const scenario = ofComponent.find((s) => s.name === check.scenario);
  if (!scenario) {
    throw new Error(`forced colors: no ${check.component} scenario named "${check.scenario}"`);
  }

  test(`${check.component} / forced colors: ${check.scenario}`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const frameworks = new Set<Framework>([
      "react",
      ...comparedIn(scenario),
      ...(check.alsoIn ?? []),
    ]);
    for (const framework of frameworks) {
      await mountScenario(page, framework, scenario);
      const failures = await page.evaluate(unpainted, {
        painted: check.painted,
        filled: check.filled ?? [],
        unforced: check.unforced ?? [],
      });
      expect.soft(failures, `${framework}: parts lost to forced colors`).toEqual([]);
    }
  });
}
