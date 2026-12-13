/**
 * Timeline: its class recipe, and the scroll reveal every adapter shares.
 *
 * The reveal is the one piece of DOM work in blocks-core. It is written here,
 * framework-free, so React, Svelte, Vue and Angular hide and show entries by
 * exactly the same rule and so render the same attributes. blocks-core compiles
 * without the DOM library, so it describes the little it touches structurally:
 * an element is anything with `setAttribute` and a bounding box, which every
 * real `HTMLElement` is.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockTimelineOrientation } from "./showcase.js";

/**
 * A Timeline's root, on top of the section classes: which way it runs, whether
 * a vertical one alternates its entries about a centred line, and whether the
 * heading centres or starts at the edge.
 *
 * `alternate` only takes for `vertical`: a horizontal timeline's entries
 * already sit along one line, so `{ orientation: "horizontal", alternate: true }`
 * gets no alternate class.
 */
export const blockTimelineStyles = cva("block-timeline", {
  variants: {
    orientation: {
      vertical: "block-timeline--vertical",
      horizontal: "block-timeline--horizontal",
    } satisfies Record<BlockTimelineOrientation, string>,
    alternate: {
      true: "",
      false: "",
    },
    align: {
      start: "block-timeline--align-start",
      center: "block-timeline--align-center",
    },
  },
  compoundVariants: [
    { orientation: "vertical", alternate: true, class: "block-timeline--alternate" },
  ],
  defaultVariants: { orientation: "vertical", alternate: false, align: "start" },
});

export type BlockTimelineVariants = VariantProps<typeof blockTimelineStyles>;

/** Set on the list while the reveal is watching it: entries without `data-revealed` are hidden. */
export const TIMELINE_REVEALING_ATTRIBUTE = "data-revealing";

/** Set on an entry once it has been seen. It stays: an entry never hides again. */
export const TIMELINE_REVEALED_ATTRIBUTE = "data-revealed";

/**
 * How far above the bottom of the window an entry has to come before it
 * fades in, so it rises into view rather than at the very edge.
 */
export const TIMELINE_REVEAL_ROOT_MARGIN = "0px 0px -10% 0px";

/** One entry of the list `observeTimelineReveal` watches: an `<li>`, in practice. */
export interface TimelineRevealEntry {
  setAttribute(name: string, value: string): void;
  hasAttribute(name: string): boolean;
  getBoundingClientRect(): { readonly top: number };
}

/** The list `observeTimelineReveal` watches: the Timeline's `<ol>`, in practice. */
export interface TimelineRevealList {
  readonly children: ArrayLike<TimelineRevealEntry>;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

/** The globals the reveal reads, each optional, so it does nothing where one is missing. */
interface RevealGlobals {
  innerHeight?: number;
  matchMedia?: (query: string) => { matches: boolean };
  IntersectionObserver?: new (
    callback: (entries: ReadonlyArray<{ isIntersecting: boolean; target: unknown }>) => void,
    options?: { rootMargin?: string },
  ) => {
    observe(target: unknown): void;
    unobserve(target: unknown): void;
    disconnect(): void;
  };
}

const noop = () => {};

/**
 * Fade each of a Timeline's entries in as it scrolls into view, and return the
 * cleanup that stops watching.
 *
 * Call it once the list is in the document, after the first render: the
 * server's markup, and the first render on the client, show every entry, so
 * the page works with no script and hydrates with nothing to correct. Only
 * then does this hide what the reader hasn't reached.
 *
 * - An entry already on screen, or scrolled past, is marked seen at once, in
 *   the same task that starts the watching, so nothing the reader can see
 *   ever flashes hidden. An entry with no box yet (in a hidden panel, say)
 *   counts as on screen.
 * - The rest are hidden until each comes within the window, less its bottom
 *   tenth, and then stay shown.
 * - It does nothing at all for a reader who prefers reduced motion, or where
 *   there is no IntersectionObserver, and the stylesheet shows every entry
 *   under reduced motion whatever the attributes say.
 *
 * It sets `data-revealing` on the list while it watches, and `data-revealed`
 * on each entry it has shown. The cleanup takes `data-revealing` off, which
 * shows every entry again, and leaves `data-revealed` where it is, so a
 * second call (after the entries change, say) shows nothing twice.
 */
export function observeTimelineReveal(list: TimelineRevealList): () => void {
  const env = globalThis as unknown as RevealGlobals;
  const Observer = env.IntersectionObserver;
  if (typeof Observer !== "function") return noop;
  if (env.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return noop;

  const height = env.innerHeight ?? 0;
  const pending: TimelineRevealEntry[] = [];
  for (const entry of Array.from(list.children)) {
    if (entry.hasAttribute(TIMELINE_REVEALED_ATTRIBUTE)) continue;
    if (entry.getBoundingClientRect().top < height) {
      entry.setAttribute(TIMELINE_REVEALED_ATTRIBUTE, "");
    } else {
      pending.push(entry);
    }
  }
  if (pending.length === 0) return noop;

  const observer = new Observer(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        (target as TimelineRevealEntry).setAttribute(TIMELINE_REVEALED_ATTRIBUTE, "");
        observer.unobserve(target);
      }
    },
    { rootMargin: TIMELINE_REVEAL_ROOT_MARGIN },
  );
  list.setAttribute(TIMELINE_REVEALING_ATTRIBUTE, "");
  for (const entry of pending) observer.observe(entry);

  return () => {
    observer.disconnect();
    list.removeAttribute(TIMELINE_REVEALING_ATTRIBUTE);
  };
}
