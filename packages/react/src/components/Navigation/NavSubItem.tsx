import type { ComponentPropsWithoutRef, Ref } from "react";
import { clsx } from "clsx";
import { Icon } from "../Icon/index.js";
import { navSubItemStyles } from "@ui-organized/core";
import { useNavContext } from "./NavContext.js";
import type { NavSubItemProps } from "./Navigation.types.js";
import "@ui-organized/core/components/Navigation/Navigation.css";
import { forwardRefNamed } from "../../utils/forwardRefNamed.js";

const ICON_SIZE = 20;

/**
 * A row inside a NavItem's sub-list. `ref` reaches its `<button>`, or the `<a>`
 * it renders for `href`.
 */
export const NavSubItem = /* @__PURE__ */ forwardRefNamed<HTMLButtonElement, NavSubItemProps>(
  "NavSubItem",
  function NavSubItem(
    { label, icon, selected = false, collapsed, disabled, className, href, target, rel, ...rest },
    ref,
  ) {
    const { collapsed: contextCollapsed } = useNavContext();
    const isCollapsed = collapsed ?? contextCollapsed;

    const rowClass = clsx(
      "text-default-body-medium",
      navSubItemStyles({ selected }),
      isCollapsed && "nav-sub-item--collapsed",
      className,
    );
    const title = isCollapsed && typeof label === "string" ? label : undefined;
    const content = (
      <>
        {icon && <Icon name={icon} size={ICON_SIZE} className="nav-sub-item__icon" />}
        <span className="nav-sub-item__label">{label}</span>
      </>
    );

    if (href !== undefined) {
      // Disabled, the link keeps its role but loses its `href`, so it can't be
      // followed, opened in a new tab or reached with Tab.
      return (
        <a
          ref={ref as unknown as Ref<HTMLAnchorElement>}
          className={rowClass}
          href={disabled ? undefined : href}
          target={target}
          rel={rel}
          {...(disabled ? { role: "link", "aria-disabled": true } : {})}
          aria-current={selected ? "page" : undefined}
          title={title}
          {...(rest as ComponentPropsWithoutRef<"a">)}
        >
          {content}
        </a>
      );
    }

    return (
      <button
        ref={ref}
        type="button"
        className={rowClass}
        disabled={disabled}
        aria-current={selected ? "page" : undefined}
        title={title}
        {...rest}
      >
        {content}
      </button>
    );
  },
);
