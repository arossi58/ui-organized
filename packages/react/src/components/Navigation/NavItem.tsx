import { useId, useState, type ComponentPropsWithoutRef, type Ref } from "react";
import { clsx } from "clsx";
import { Icon } from "../Icon/index.js";
import { navItemStyles } from "@ui-organized/core";
import { useNavContext } from "./NavContext.js";
import type { NavItemProps } from "./Navigation.types.js";
import "@ui-organized/core/components/Navigation/Navigation.css";
import { glyph } from "../../icons/glyph.js";
import { forwardRefNamed } from "../../utils/forwardRefNamed.js";

const ICON_SIZE = 18;
const CARET_SIZE = 20;

/**
 * A sidebar row, optionally expanding a sub-list. `ref` reaches its `<button>`,
 * or the `<a>` it renders for `href`.
 */
export const NavItem = /* @__PURE__ */ forwardRefNamed<HTMLButtonElement, NavItemProps>(
  "NavItem",
  function NavItem(
    {
      label,
      icon,
      selected = false,
      collapsed,
      disabled,
      children,
      expanded,
      defaultExpanded = false,
      onExpandedChange,
      className,
      onClick,
      href,
      target,
      rel,
      ...rest
    },
    ref,
  ) {
    const { collapsed: contextCollapsed } = useNavContext();
    const isCollapsed = collapsed ?? contextCollapsed;

    const expandable = children != null && children !== false;
    // An icon-only rail has no room for an inline sub-list, so suppress it.
    const showSubList = expandable && !isCollapsed;

    const isControlled = expanded !== undefined;
    const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
    const isExpanded = isControlled ? expanded : internalExpanded;
    const subListId = useId();
    // An item showing its sub-list opens it, so it stays a button.
    const link = href !== undefined && !showSubList;

    const handleClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
      if (showSubList) {
        const next = !isExpanded;
        if (!isControlled) setInternalExpanded(next);
        onExpandedChange?.(next);
      }
      onClick?.(event);
    };

    const triggerClass = clsx(
      "text-default-body-medium",
      navItemStyles({ selected, expandable: showSubList }),
    );
    const title = isCollapsed && typeof label === "string" ? label : undefined;
    const content = (
      <>
        <span className="nav-item__content">
          {icon && <Icon name={icon} size={ICON_SIZE} className="nav-item__icon" />}
          <span className="nav-item__label">{label}</span>
        </span>
        {showSubList && (
          <Icon
            name={glyph(isExpanded ? "chevron-up" : "chevron-down")}
            size={CARET_SIZE}
            className="nav-item__caret"
          />
        )}
      </>
    );

    return (
      <div
        className={clsx(
          "nav-item",
          isCollapsed && "nav-item--collapsed",
          showSubList && isExpanded && "nav-item--expanded",
          className,
        )}
      >
        {link ? (
          // Disabled, the link keeps its role but loses its `href`, so it can't
          // be followed, opened in a new tab or reached with Tab.
          <a
            ref={ref as unknown as Ref<HTMLAnchorElement>}
            className={triggerClass}
            href={disabled ? undefined : href}
            target={target}
            rel={rel}
            {...(disabled ? { role: "link", "aria-disabled": true } : {})}
            aria-current={selected ? "page" : undefined}
            title={title}
            onClick={onClick as ComponentPropsWithoutRef<"a">["onClick"]}
            {...(rest as ComponentPropsWithoutRef<"a">)}
          >
            {content}
          </a>
        ) : (
          <button
            ref={ref}
            type="button"
            className={triggerClass}
            disabled={disabled}
            aria-current={selected ? "page" : undefined}
            aria-expanded={showSubList ? isExpanded : undefined}
            aria-controls={showSubList ? subListId : undefined}
            title={title}
            onClick={handleClick}
            {...rest}
          >
            {content}
          </button>
        )}
        {showSubList && (
          // `role="group"`, not `list`: the sub-items are buttons, and a list may
          // only contain listitems — the mismatch is an ARIA error. What the panel
          // actually is here is the disclosure the button above expands.
          <div id={subListId} className="nav-item__sub-list" role="group">
            <div className="nav-item__sub-list-inner">{children}</div>
          </div>
        )}
      </div>
    );
  },
);
