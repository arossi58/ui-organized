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
  return { component, props: raw ? JSON.parse(raw) : {}, dir };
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
 * without remounting it: a `copyProps` step (see scenario.ts).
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
}

export interface ParityWindow extends Window {
  __paritySettle?: () => Promise<unknown>;
  __parityCopyProps?: () => Promise<void>;
}

export function mountPoint(): HTMLElement {
  const el = document.getElementById("mount");
  if (!el) throw new Error("parity harness: #mount is missing");
  return el;
}
