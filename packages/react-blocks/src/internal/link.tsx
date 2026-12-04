import type { MouseEvent, MouseEventHandler, ReactElement } from "react";
import { Button, type ButtonProps } from "@ui-organized/react";
import type { BlockLink, RenderLink } from "../types.js";

/** The key a list of links renders under. */
export function blockLinkKey(link: BlockLink, index: number): string {
  return link.id ?? (typeof link.label === "string" ? link.label : String(index));
}

/**
 * Render a block's link as the library's `Button` (`link-neutral` unless the
 * caller says otherwise), through the link's own `render`, the block's
 * `renderLink`, or a plain `<a href>`, in that order.
 *
 * `data-block-link` marks it for blocks that react to a link being followed,
 * such as HeaderNav closing its sheet.
 *
 * Button's `render` clone sets `onClick` on the element, which would drop the
 * element's own handler (a router `<Link>`'s navigation, say), so the two are
 * chained here: the link's first, then the element's.
 */
export function blockLink(
  link: BlockLink,
  renderLink?: RenderLink,
  props: Omit<ButtonProps, "render" | "href" | "onClick" | "children"> = {},
): ReactElement {
  const render = link.render ?? renderLink?.(link);
  const own = (render?.props as { onClick?: MouseEventHandler<HTMLElement> } | undefined)?.onClick;
  const onClick =
    link.onClick || own
      ? (event: MouseEvent<HTMLElement>) => {
          link.onClick?.(event);
          own?.(event);
        }
      : undefined;

  return (
    <Button
      intent="link-neutral"
      {...props}
      render={render}
      href={render ? undefined : link.href}
      aria-current={link.current ? "page" : undefined}
      data-block-link=""
      onClick={onClick as ButtonProps["onClick"]}
    >
      {link.label}
    </Button>
  );
}
