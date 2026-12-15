/**
 * The cases PageLoader is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * `label` is a text prop. `as` stands for React's `render`.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. PageLoader has one slot, the default one, named `children`:
 * with it the loader wraps the slot's element, without it the loader is the
 * indicator alone.
 *
 * ── The delay ───────────────────────────────────────────────────────────────
 *
 * A delayed loader shows nothing until its delay has passed, and the delay
 * starts only once mounted. A static render (the SSR gate) is therefore its
 * empty wrapper, or its children untouched. In the browser a static capture
 * would race the timer, so the static cases use `NEVER`, a delay no run
 * outlasts, and the scenarios use `SOON` and wait for the indicator.
 *
 * `loading: false` with no children renders nothing at all.
 */
import type { BlockPageLoaderVariant } from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

/** Slot: `children`. */
export type PageLoaderCaseProps = {
  variant?: BlockPageLoaderVariant;
  loading?: boolean;
  delay?: number;
  label?: string;
  showLabel?: boolean;
  fill?: boolean;
  as?: string;
  slots?: ParitySlots;
};

/** A delay no run outlasts: ten minutes. */
export const NEVER = 600_000;
/** A delay a scenario waits out. */
export const SOON = 150;

const CHILDREN = { children: "Posts" };

export const PAGE_LOADER_CASES: BlockCase<PageLoaderCaseProps>[] = [
  { name: "default", props: {} },
  { name: "label", props: { label: "Loading posts" } },
  // The label is the status's text, so the status has no `aria-label`.
  { name: "label shown", props: { label: "Loading posts", showLabel: true } },
  { name: "variant/bar", props: { variant: "bar" } },
  // A bar shows no label: it stays the accessible name.
  {
    name: "variant/bar, label shown",
    props: { variant: "bar", label: "Loading posts", showLabel: true },
  },
  { name: "fill", props: { fill: true } },
  { name: "fill, bar", props: { fill: true, variant: "bar" } },
  // Nothing at all.
  { name: "not loading", props: { loading: false } },
  // The children, busy and inert under the indicator.
  { name: "children", props: { slots: CHILDREN } },
  { name: "children, label shown", props: { showLabel: true, slots: CHILDREN } },
  { name: "children, bar", props: { variant: "bar", slots: CHILDREN } },
  { name: "children, fill", props: { fill: true, slots: CHILDREN } },
  // The wrapper and the children's box stay, with nothing on them.
  { name: "children, not loading", props: { loading: false, slots: CHILDREN } },
  // Still waiting: the empty wrapper, and the children untouched.
  { name: "delay, waiting", props: { delay: NEVER } },
  { name: "delay, waiting, children", props: { delay: NEVER, slots: CHILDREN } },
  { name: "delay, not loading", props: { delay: NEVER, loading: false, slots: CHILDREN } },
  { name: "as/main", props: { as: "main", slots: CHILDREN } },
];
