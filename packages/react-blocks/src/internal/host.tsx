import {
  cloneElement,
  createElement,
  isValidElement,
  useCallback,
  type ForwardedRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { cx } from "@ui-organized/blocks-core";

/**
 * Render a block's host element: `tag`, or the caller's `render` element with
 * the block's props merged in (classes joined, the rest the block's). The
 * render element's own children are replaced by the block's.
 */
export function renderHost(
  tag: string,
  render: ReactElement | undefined,
  props: { className?: string; ref?: Ref<never> } & Record<string, unknown>,
  children: ReactNode,
): ReactElement {
  if (isValidElement<{ className?: string }>(render)) {
    return cloneElement(
      render,
      { ...props, className: cx(props.className, render.props.className) },
      children,
    );
  }
  return createElement(tag, props, children);
}

/** Hand an element to a forwarded ref, whichever kind the caller passed. */
export function assignRef<T>(ref: ForwardedRef<T> | undefined, el: T | null): void {
  if (typeof ref === "function") ref(el);
  else if (ref != null) ref.current = el;
}

/**
 * The ref callback for a block's root when the block looks inside it (to move
 * focus) too: it fills the block's own `root` and the caller's forwarded ref
 * with the same element. Pass it as the host's `ref`.
 */
export function useHostRef<T extends HTMLElement>(
  root: { current: T | null },
  ref: ForwardedRef<T>,
): (el: T | null) => void {
  return useCallback(
    (el: T | null) => {
      root.current = el;
      assignRef(ref, el);
    },
    [root, ref],
  );
}
