import type { ReactElement, ReactNode } from "react";
import type { IconComponent, IconName, NavigationMenuItemProps } from "@ui-organized/react";
import type { BlockHeaderNavCollapse } from "@ui-organized/blocks-core";
import type { BlockLink, BlockSectionProps, RenderLink } from "../../types.js";

/** A link in the bar, or in a group's panel. */
export interface HeaderNavLink extends BlockLink {
  /** In a group's panel: a line under the label. */
  description?: ReactNode;
  /** In a group's panel: an icon before the label. Its native name in the active icon set, or a component. */
  icon?: IconName | IconComponent;
}

/** A trigger in the bar that opens a panel of links. In the sheet it is an accordion section. */
export interface HeaderNavGroup {
  /** A stable key. Defaults to the label when that is a string. */
  id?: string;
  /** The trigger's text. */
  label: ReactNode;
  /** The panel's links, in reading order. */
  links: HeaderNavLink[];
  /** The panel's columns of links. Defaults to 1. */
  columns?: NavigationMenuItemProps["columns"];
}

/** An entry in the bar: a link straight to a page, or a group of them. */
export type HeaderNavItem = HeaderNavLink | HeaderNavGroup;

export interface HeaderNavProps extends Omit<BlockSectionProps, "padding"> {
  /** The site's mark at the start, usually a link home. */
  brand?: ReactNode;
  /** The links and groups, in the bar where it has room and in a sheet where it hasn't. */
  items?: HeaderNavItem[];
  /**
   * Buttons at the end, such as Sign in. Where the links fold behind the menu
   * button, these go with them, to the foot of the sheet.
   */
  actions?: ReactNode;
  /** A fallback for links without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** Stick to the top of the page as it scrolls. Defaults to false. */
  sticky?: boolean;
  /** Fold the links behind a menu button below this breakpoint of the bar's width. Defaults to `md`. */
  collapseBelow?: BlockHeaderNavCollapse;
  /** Whether the sheet is open, controlled. */
  open?: boolean;
  /** Whether the sheet is open at first, uncontrolled. Defaults to false. */
  defaultOpen?: boolean;
  /** Called when the sheet opens or closes, including when a link in it is followed. */
  onOpenChange?: (open: boolean) => void;
  /** The nav's accessible name, in the bar and in the sheet. Defaults to "Main". */
  navLabel?: string;
  /** The menu button's accessible name. Defaults to "Open navigation". */
  menuLabel?: string;
  /** The sheet's title. Defaults to "Menu". */
  sheetTitle?: string;
  /** The element to render instead of `<header>`. Its own children are replaced. */
  render?: ReactElement;
}
