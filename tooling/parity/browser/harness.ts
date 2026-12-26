/**
 * The half of the browser gate that runs in the page.
 *
 * Deliberately almost empty. Which states to drive, which subtrees to compare
 * and what counts as a difference all live in the Playwright spec, so the page
 * has no opinion the three frameworks could implement differently — it reads a
 * component name and a props object out of the URL and mounts one thing.
 */

export interface HarnessCase {
  component: string;
  props: Record<string, unknown>;
  /** The scenario's writing direction; `?dir=rtl` in the URL, left to right otherwise. */
  dir: "ltr" | "rtl";
}

export function caseFromUrl(): HarnessCase {
  const params = new URLSearchParams(location.search);
  const component = params.get("component");
  if (!component) throw new Error("parity harness: ?component= is required");
  const raw = params.get("props");
  const dir = params.get("dir") === "rtl" ? "rtl" : "ltr";
  return { component, props: withRecorders(raw ? JSON.parse(raw) : {}), dir };
}

/**
 * Props arrive as JSON, which has no functions, so a callback is asked for by
 * marker: each top-level `RECORD` (scenarios/scenario.ts) becomes a function
 * that appends what it was called with to `window.__parityCalls[name]`. For a
 * spec that has to know what a component *reported*, which the DOM does not
 * show: ImageCropper's zoom reaches the page only through `onZoomChange`.
 *
 * A scenario that records must not also `copyProps`: a function cannot be
 * cloned.
 */
function withRecorders(props: Record<string, unknown>): Record<string, unknown> {
  const parity = window as ParityWindow;
  for (const [name, value] of Object.entries(props)) {
    if (!value || typeof value !== "object" || !("$record" in value)) continue;
    props[name] = (...args: unknown[]) => {
      const calls = (parity.__parityCalls ??= {});
      (calls[name] ??= []).push(args.length === 1 ? args[0] : args);
    };
  }
  return props;
}

/**
 * Puts the page in the scenario's direction before anything mounts, the way an
 * app sets `<html dir>`: the stylesheets follow it, and Angular's CDK
 * `Directionality` reads it when it is first injected. React, Svelte and Vue
 * also wrap the fixture in their `DirectionProvider`, which is the half an app
 * adds for Ark. A left-to-right scenario touches nothing.
 */
export function applyDirection(dir: HarnessCase["dir"]): void {
  if (dir === "rtl") document.documentElement.dir = "rtl";
}

/**
 * Two frames, not one.
 *
 * The three renderers commit at different points — React inside `flushSync`,
 * Svelte after its effect queue drains, Vue after `nextTick` — and Ark schedules
 * its own measurement on top of that. Waiting a fixed number of frames is
 * uniform across all three, where each framework's own "done" signal would mean
 * a subtly different moment. The spec still waits on the state it expects, so
 * this only has to be enough to mount, never enough to settle an animation.
 */
export function signalReady(): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => document.documentElement.setAttribute("data-parity-ready", ""));
  });
}

/**
 * A framework's own "finished rendering", for the one that needs to say so.
 *
 * React, Svelte and Vue render an event's result before the browser's next
 * task: React's discrete events take the sync lane, and Svelte and Vue flush
 * on a microtask. Zoneless Angular schedules its render on a timer-or-frame
 * race, so a Playwright step can land between a keystroke and the render it
 * causes. A wait that an earlier state also satisfies then passes early, and
 * the capture records that state. CommandMenu's "typing filters" did exactly
 * this on CI: four keys typed, and Angular still showing what "o" matched.
 *
 * `mountScenario` awaits this after the last step. Only Angular registers one,
 * because only Angular can be caught mid-render.
 */
export function registerSettle(settle: () => Promise<unknown>): void {
  (window as ParityWindow).__paritySettle = settle;
}

/**
 * How a page hands its mounted fixture the props again, as deep copies,
 * without remounting it: a `copyProps` step (see scenario.ts). And how a spec
 * changes some of them, through the same path: `__paritySetProps(patch)`, for
 * what a page does to a mounted component, like ImageCropper given a new `src`.
 *
 * A refetch, or a parent rebuilding its arrays, gives a component equal data
 * in new objects. Each library updates what it already rendered in its own
 * way, so each page registers its own: React renders the tree again, Svelte
 * and Vue swap a reactive props object, Angular writes the copy into the
 * object its fixture reads and runs change detection. The copy is made here,
 * so all four get the same one.
 */
export function registerCopyProps(
  props: Record<string, unknown>,
  resupply: (next: Record<string, unknown>) => unknown,
): void {
  let current = props;
  (window as ParityWindow).__parityCopyProps = async () => {
    current = structuredClone(current);
    await resupply(current);
  };
  (window as ParityWindow).__paritySetProps = async (patch) => {
    current = { ...current, ...patch };
    await resupply(current);
  };
}

export interface ParityWindow extends Window {
  __paritySettle?: () => Promise<unknown>;
  __parityCopyProps?: () => Promise<void>;
  /** Render the fixture again with these props changed; see `registerCopyProps`. */
  __paritySetProps?: (patch: Record<string, unknown>) => Promise<void>;
  /** How many times the form wrapper's submit went through; see `wrapInForm`. */
  __paritySubmits?: number;
  /** What each recorded callback prop was called with; see `RECORD`. */
  __parityCalls?: Record<string, unknown[]>;
}

export function mountPoint(): HTMLElement {
  const el = document.getElementById("mount");
  if (!el) throw new Error("parity harness: #mount is missing");
  if (new URLSearchParams(location.search).has("form")) wrapInForm(el);
  return el;
}

/**
 * `?form` puts the mount inside a real `<form>` with a Submit and a Reset button
 * after it, for the forms spec (`forms.browser.spec.ts`).
 *
 * The buttons sit outside `#mount`, so nothing the other specs capture changes,
 * and they are plain buttons rather than any library's, so all four libraries
 * are measured against the same form. A submit that gets past the browser's
 * validation is counted and cancelled: the page has to stay put for the spec to
 * read what the form would have sent.
 */
function wrapInForm(mount: HTMLElement): void {
  if (mount.parentElement?.id === "parity-form") return;
  const form = document.createElement("form");
  form.id = "parity-form";
  mount.replaceWith(form);
  form.append(mount);
  for (const [type, label] of [
    ["submit", "Submit"],
    ["reset", "Reset"],
  ] as const) {
    const button = document.createElement("button");
    button.type = type;
    button.id = `parity-${type}`;
    button.textContent = label;
    form.append(button);
  }
  const win = window as ParityWindow;
  win.__paritySubmits = 0;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    win.__paritySubmits = (win.__paritySubmits ?? 0) + 1;
  });
}
