import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type { BlockPageLoaderVariant } from "@ui-organized/blocks-core";

export interface PageLoaderProps extends HTMLAttributes<HTMLElement> {
  /**
   * `spinner` turns in the middle of the loader's area. `bar` sweeps along its
   * top edge. Defaults to `spinner`.
   */
  variant?: BlockPageLoaderVariant;
  /**
   * Whether the page is loading. False renders nothing, or the children alone
   * when it wraps any. Defaults to true.
   */
  loading?: boolean;
  /**
   * How long to wait, in milliseconds, before showing anything, so a load
   * that finishes sooner shows no flash. The wait starts once the page's
   * script has run: the server renders a delayed loader as its empty wrapper.
   * Defaults to 0.
   */
  delay?: number;
  /**
   * What is loading: the indicator's accessible name, and the text under the
   * spinner with `showLabel`. Defaults to "Loading".
   */
  label?: string;
  /** `spinner` only: show the label under the spinner. Defaults to false. */
  showLabel?: boolean;
  /**
   * Cover the whole window, for a page that is loading. False fills the
   * loader's container, at least 12rem tall, so it can stand in for one region
   * of a page. Defaults to false.
   */
  fill?: boolean;
  /**
   * What is loading. Given, the loader wraps it: while the indicator shows it
   * lies over the children, which are dimmed, `aria-busy` and `inert`.
   * Without children the loader is the indicator alone.
   */
  children?: ReactNode;
  /** The element to render instead of `<div>`. Its own children are replaced. */
  render?: ReactElement;
}
