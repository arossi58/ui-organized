import type { Snippet } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

/** Side of the trigger to position the tooltip against. */
export type TooltipSide = "top" | "right" | "bottom" | "left";
/** Alignment along the chosen side. */
export type TooltipAlign = "start" | "center" | "end";

/**
 * The trigger's props, as a function so they are spread at the point of use.
 * Mirrors Ark's own `PropsFn` for its trigger, a button; see
 * `CollapsibleTriggerPropsFn` for why it is declared here.
 */
export type TooltipPropsFn = (props?: HTMLButtonAttributes) => HTMLAttributes<HTMLElement>;

export interface TooltipProps {
  /** Content shown in the tooltip bubble. A string, or a snippet. */
  content: string | Snippet;
  /**
   * The trigger's content, set inside a button of the tooltip's own, so text or
   * an icon, never a Button, a link or anything else interactive: give those to
   * `asChild`.
   *
   * React and Vue make a single element child the trigger by themselves; a
   * snippet cannot be inspected, so here the caller chooses, and a development
   * build warns about an interactive child. Left out when `asChild` renders the
   * trigger.
   */
  children?: Snippet;
  /**
   * Make an element of your own the trigger, in place of the tooltip's button:
   * a Button, a link, a picture. Receives the trigger's props as a function, to
   * spread on that element, the way Button's `asChild` and Ark's own do; pass
   * your own handlers through it, `props({ onclick })`, so both run. The element
   * should be focusable, or the tooltip opens on hover alone.
   *
   * ```svelte
   * <Tooltip content="Copy link">
   *   {#snippet asChild(props)}
   *     <Button intent="ghost" {...props({ onclick: copy })}>Copy</Button>
   *   {/snippet}
   * </Tooltip>
   * ```
   */
  asChild?: Snippet<[TooltipPropsFn]>;
  /** Side of the trigger to position against. Defaults to 'top'. */
  side?: TooltipSide;
  /** Alignment along the chosen side. Defaults to 'center'. */
  align?: TooltipAlign;
  /** Gap between the trigger and bubble, in px. Defaults to 6. */
  sideOffset?: number;
  /** Delay before opening, in ms. Falls back to a wrapping TooltipProvider. */
  delay?: number;
  /** Delay before closing, in ms. Falls back to a wrapping TooltipProvider. */
  closeDelay?: number;
  /** When true, renders the trigger without a tooltip. */
  disabled?: boolean;
  /** Open state. Bindable: `bind:open`. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. */
  defaultOpen?: boolean;
  /** Callback fired when the open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Portal container. Defaults to document.body. */
  container?: HTMLElement | null;
}

export interface TooltipProviderProps {
  children: Snippet;
  /** Default delay before opening, in ms, for descendant tooltips. */
  delay?: number;
  /** Default delay before closing, in ms, for descendant tooltips. */
  closeDelay?: number;
}
