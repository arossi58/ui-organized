import type { Snippet } from "svelte";
import type { ControlSize } from "@ui-organized/core";

export interface AccordionItem {
  /** Unique value identifying this item. */
  value: string | number;
  /**
   * Header label shown in the trigger. A string, or a snippet. The snippet is
   * handed its item, so one snippet can render every item from a list — Svelte
   * has no public way to bind an argument to a snippet, and a snippet per item
   * cannot be declared from a loop.
   */
  title: string | Snippet<[AccordionItem]>;
  /** Panel content revealed when the item is open. Handed its item, as `title` is. */
  content: string | Snippet<[AccordionItem]>;
  /** Whether this item is disabled. */
  disabled?: boolean;
}

export interface AccordionProps {
  /** Item definitions including titles and panel content. */
  items: AccordionItem[];
  /** Whether multiple panels can be open at once. Defaults to true. */
  multiple?: boolean;
  /** Open item values. Bindable: `bind:value`. */
  value?: (string | number)[];
  /** Initial open item values for uncontrolled usage. */
  defaultValue?: (string | number)[];
  /** Callback fired when the set of open items changes. */
  onValueChange?: (value: (string | number)[]) => void;
  /** Whether the entire accordion is disabled. */
  disabled?: boolean;
  /** Visual variant. Defaults to 'default'. */
  variant?: "default" | "bordered" | "separated";
  /** Sizing of triggers and panels. Defaults to 'md'. */
  size?: ControlSize;
  /**
   * The level of the heading each item's trigger sits in, so a screen reader
   * can move through the items by heading. One below the heading the accordion
   * sits under; never 1, which is the page's own. Defaults to 3.
   */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  class?: string;
}
