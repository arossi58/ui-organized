import {
  cloneElement,
  createElement,
  isValidElement,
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
