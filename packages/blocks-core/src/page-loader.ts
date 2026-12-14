/**
 * PageLoader: its class recipe, and the delay every adapter shares.
 *
 * The delay is written here, framework-free, so React, Svelte, Vue and Angular
 * wait by the same rule. blocks-core compiles without the DOM library, so it
 * describes the timer it uses structurally, as `observeTimelineReveal` does
 * its observer.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockPageLoaderVariant } from "./content.js";

/**
 * A PageLoader's root. Not a section, so it carries no section classes.
 *
 * `fill` covers the window; without it the loader fills its container.
 * `wrapping` is set when it has children to stand over, and `active` while its
 * indicator shows: the two together dim the children.
 */
export const blockPageLoaderStyles = cva("block-page-loader", {
  variants: {
    variant: {
      spinner: "block-page-loader--spinner",
      bar: "block-page-loader--bar",
    } satisfies Record<BlockPageLoaderVariant, string>,
    fill: {
      true: "block-page-loader--fill",
      false: "",
    },
    wrapping: {
      true: "block-page-loader--wrapping",
      false: "",
    },
    active: {
      true: "block-page-loader--active",
      false: "",
    },
  },
  defaultVariants: { variant: "spinner", fill: false, wrapping: false, active: false },
});

export type BlockPageLoaderVariants = VariantProps<typeof blockPageLoaderStyles>;

/** The timer `startPageLoaderDelay` uses, each half optional, so it shows at once where one is missing. */
interface DelayGlobals {
  setTimeout?: (callback: () => void, ms: number) => unknown;
  clearTimeout?: (handle: never) => void;
}

const noop = () => {};

/**
 * Whether a PageLoader shows its indicator on its first render, the server's
 * included: only when it is loading and has no delay to wait out. A delayed
 * loader renders its empty wrapper first, and `startPageLoaderDelay` shows it
 * once mounted.
 */
export function pageLoaderShowsAtOnce(loading: boolean, delay: number): boolean {
  return loading && !(delay > 0);
}

/**
 * Call `show` once `delay` milliseconds have passed, and return the cleanup
 * that calls the wait off.
 *
 * Call it after mount, and again (cleaning the last one up first) whenever
 * `loading` or `delay` changes; clean up on unmount. `show` runs at most once
 * and never after the cleanup. A delay of zero or less, or one that isn't a
 * number, shows in the same task, as does a runtime with no timer.
 */
export function startPageLoaderDelay(delay: number, show: () => void): () => void {
  const env = globalThis as unknown as DelayGlobals;
  if (!(delay > 0) || typeof env.setTimeout !== "function") {
    show();
    return noop;
  }
  let pending = true;
  const handle = env.setTimeout(() => {
    if (!pending) return;
    pending = false;
    show();
  }, delay);
  return () => {
    if (!pending) return;
    pending = false;
    env.clearTimeout?.(handle as never);
  };
}
