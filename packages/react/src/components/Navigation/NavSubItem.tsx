import { clsx } from "clsx";
import { Icon } from "../Icon/index.js";
import { navSubItemStyles } from "@ui-organized/core";
import { useNavContext } from "./NavContext.js";
import type { NavSubItemProps } from "./Navigation.types.js";
import "@ui-organized/core/components/Navigation/Navigation.css";
import { forwardRefNamed } from "../../utils/forwardRefNamed.js";

const ICON_SIZE = 20;

/** A row inside a NavItem's sub-list. `ref` reaches its `<button>`. */
export const NavSubItem = /* @__PURE__ */ forwardRefNamed<HTMLButtonElement, NavSubItemProps>(
  "NavSubItem",
  function NavSubItem(
    { label, icon, selected = false, collapsed, disabled, className, ...rest },
    ref,
  ) {
    const { collapsed: contextCollapsed } = useNavContext();
    const isCollapsed = collapsed ?? contextCollapsed;

    return (
      <button
        ref={ref}
        type="button"
        className={clsx(
          "text-default-body-medium",
          navSubItemStyles({ selected }),
          isCollapsed && "nav-sub-item--collapsed",
          className,
        )}
        disabled={disabled}
        aria-current={selected ? "page" : undefined}
        title={isCollapsed && typeof label === "string" ? label : undefined}
        {...rest}
      >
        {icon && <Icon name={icon} size={ICON_SIZE} className="nav-sub-item__icon" />}
        <span className="nav-sub-item__label">{label}</span>
      </button>
    );
  },
);
