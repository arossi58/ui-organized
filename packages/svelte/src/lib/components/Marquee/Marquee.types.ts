import type { Snippet } from "svelte";

export interface MarqueeItem {
  /** Unique id across the marquee. */
  id: string;
  /**
   * Item contents. A string, or a snippet for anything richer.
   *
   * React takes a ReactNode here, which can be either. Svelte has no single
   * type that covers both, so the union is explicit and the component renders
   * whichever it was given.
   */
  content?: string | Snippet;
}

export interface MarqueeProps {
  /** The items to scroll, in order. */
  items: MarqueeItem[];
  /** Pixels travelled per second. Higher is faster. Defaults to 50. */
  speed?: number;
  /** Seconds to wait before the first pass. Defaults to 0. */
  delay?: number;
  /** Scroll direction. Defaults to 'horizontal'. */
  orientation?: "horizontal" | "vertical";
  /** Reverses the travel direction. Defaults to false. */
  reverse?: boolean;
  /** Gap between items. Defaults to the space-04 token. */
  spacing?: string;
  /** Repeats the content until the track is full, so there is never a gap. Defaults to true. */
  autoFill?: boolean;
  /** Also pauses while hovered or focused, and plays again when that ends. Defaults to false. */
  pauseOnInteraction?: boolean;
  /**
   * Starts paused, as if its pause button had been pressed: it stays still
   * until the button plays it. Useful for deterministic snapshots.
   * Defaults to false.
   */
  defaultPaused?: boolean;
  /** Number of passes before stopping. 0 scrolls forever. Defaults to 0. */
  loopCount?: number;
  /** Fades the leading and trailing edges into the background. Defaults to true. */
  showEdges?: boolean;
  /**
   * The pause button's accessible name while the marquee moves. Every marquee
   * has the button, in its trailing corner, so motion can be stopped without a
   * pointer (WCAG 2.2.2); it is hidden for readers who prefer reduced motion,
   * where nothing moves. Defaults to "Pause marquee".
   */
  pauseLabel?: string;
  /** The same button's name while the marquee is paused. Defaults to "Play marquee". */
  playLabel?: string;
  class?: string;
}
