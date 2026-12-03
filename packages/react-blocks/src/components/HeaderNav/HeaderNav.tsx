import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  Accordion,
  Icon,
  internalGlyph as glyph,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetTitle,
  SheetTrigger,
} from "@ui-organized/react";
import { blockHeaderNavStyles, cx } from "@ui-organized/blocks-core";
import { blockLink, blockLinkKey } from "../../internal/link.js";
import type { RenderLink } from "../../types.js";
import { Section } from "../Section/Section.js";
import type {
  HeaderNavGroup,
  HeaderNavItem,
  HeaderNavLink,
  HeaderNavProps,
} from "./HeaderNav.types.js";

const isGroup = (item: HeaderNavItem): item is HeaderNavGroup =>
  Array.isArray((item as HeaderNavGroup).links);

const groupKey = (group: HeaderNavGroup, index: number) =>
  group.id ?? (typeof group.label === "string" ? group.label : String(index));

/**
 * The bar across the top of a page: the brand, the site's links and the
 * actions. Where the bar has room the links are a NavigationMenu; where it
 * hasn't, they fold behind a menu button into a Sheet, with each group an
 * accordion section. The fold is CSS alone, at a container breakpoint.
 *
 * The actions go with the links: in the bar where it has room, and at the
 * foot of the sheet where it hasn't, since a phone's bar seldom fits the brand,
 * two buttons and the menu button.
 *
 * Both navs are named "Main", and only one is ever in the accessibility tree:
 * the bar's is `display: none` while folded, and the sheet's is rendered only
 * while the sheet is open.
 */
export const HeaderNav = forwardRef<HTMLElement, HeaderNavProps>(function HeaderNav(
  {
    brand,
    items = [],
    actions,
    renderLink,
    sticky = false,
    collapseBelow = "md",
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    navLabel = "Main",
    menuLabel = "Open navigation",
    sheetTitle = "Menu",
    render,
    className,
    ...props
  },
  ref,
) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOwnOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  // An open sheet whose button has gone, because the bar grew past the
  // breakpoint, is closed: the links are back in the bar.
  const toggleRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const toggle = toggleRef.current;
    if (!open || !toggle || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (toggle.getClientRects().length === 0) setOpen(false);
    });
    observer.observe(toggle.closest(".block-header-nav") ?? toggle);
    return () => observer.disconnect();
  }, [open, setOpen]);

  // Following a link in the sheet closes it, after the link's own handlers:
  // one of the items, or an action that is a link. A button, such as an
  // accordion trigger, leaves it open.
  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest?.("[data-block-link], a[href]")) setOpen(false);
  };

  const hasItems = items.length > 0;

  return (
    <Section
      ref={ref}
      render={render ?? <header />}
      padding="none"
      {...props}
      className={cx(blockHeaderNavStyles({ collapseBelow, sticky }), className)}
    >
      <Sheet open={open} onOpenChange={setOpen}>
        <div className="block-header-nav__bar">
          {brand != null && <div className="block-header-nav__brand">{brand}</div>}
          {hasItems && (
            <div className="block-header-nav__menu">
              <NavigationMenu aria-label={navLabel}>
                {items.map((item, index) =>
                  isGroup(item) ? (
                    <NavigationMenuItem
                      key={groupKey(item, index)}
                      value={`item-${index}`}
                      label={item.label}
                      columns={item.columns}
                    >
                      {item.links.map((link, i) => (
                        <MenuLink key={blockLinkKey(link, i)} link={link} renderLink={renderLink} />
                      ))}
                    </NavigationMenuItem>
                  ) : (
                    <NavigationMenuItem key={blockLinkKey(item, index)} value={`item-${index}`}>
                      <MenuLink link={item} renderLink={renderLink} />
                    </NavigationMenuItem>
                  ),
                )}
              </NavigationMenu>
            </div>
          )}
          {actions != null && (
            <div
              className={cx(
                "block-header-nav__actions",
                hasItems && "block-header-nav__actions--fold",
              )}
            >
              {actions}
            </div>
          )}
          {hasItems && (
            <span ref={toggleRef} className="block-header-nav__toggle">
              <SheetTrigger
                className="btn btn--ghost btn--md btn--icon-only"
                aria-label={menuLabel}
              >
                <Icon name={glyph("menu")} size={20} />
              </SheetTrigger>
            </span>
          )}
        </div>
        {hasItems && (
          <SheetContent
            side="right"
            size="sm"
            className="block-header-nav__sheet"
            onClick={closeOnLink}
          >
            <SheetTitle>{sheetTitle}</SheetTitle>
            <nav aria-label={navLabel} className="block-header-nav__sheet-nav">
              {sheetRuns(items).map((run, index) =>
                run.groups ? (
                  <Accordion
                    key={index}
                    items={run.groups.map(({ group, index: at }) => ({
                      value: groupKey(group, at),
                      title: group.label,
                      content: <SheetLinks links={group.links} renderLink={renderLink} />,
                    }))}
                  />
                ) : (
                  <SheetLinks key={index} links={run.links} renderLink={renderLink} />
                ),
              )}
            </nav>
            {actions != null && (
              <SheetFooter className="block-header-nav__sheet-actions">{actions}</SheetFooter>
            )}
          </SheetContent>
        )}
      </Sheet>
    </Section>
  );
});

/** A link in the bar or a panel: the link's own `render`, the block's `renderLink`, or an `<a href>`. */
function MenuLink({
  link,
  renderLink,
}: {
  link: HeaderNavLink;
  renderLink: RenderLink | undefined;
}): ReactNode {
  const render = link.render ?? renderLink?.(link);
  return (
    <NavigationMenuLink
      href={render ? undefined : link.href}
      render={render}
      current={link.current}
      icon={link.icon}
      description={link.description}
      onClick={link.onClick}
      data-block-link=""
    >
      {link.label}
    </NavigationMenuLink>
  );
}

/** The sheet's links, one full-width row each. */
function SheetLinks({
  links,
  renderLink,
}: {
  links: HeaderNavLink[];
  renderLink: RenderLink | undefined;
}): ReactNode {
  return (
    <ul className="block-header-nav__sheet-links">
      {links.map((link, index) => (
        <li key={blockLinkKey(link, index)}>
          {blockLink(link, renderLink, {
            intent: "ghost",
            size: "lg",
            className: "block-header-nav__sheet-link",
          })}
        </li>
      ))}
    </ul>
  );
}

type SheetRun =
  | { links: HeaderNavLink[]; groups?: undefined }
  | { groups: { group: HeaderNavGroup; index: number }[]; links?: undefined };

/**
 * The items in order, as runs: consecutive links as one list, and consecutive
 * groups as one accordion, so the sheet reads in the bar's order.
 */
function sheetRuns(items: HeaderNavItem[]): SheetRun[] {
  const runs: SheetRun[] = [];
  items.forEach((item, index) => {
    const last = runs[runs.length - 1];
    if (isGroup(item)) {
      if (last?.groups) last.groups.push({ group: item, index });
      else runs.push({ groups: [{ group: item, index }] });
    } else if (last?.links) last.links.push(item);
    else runs.push({ links: [item] });
  });
  return runs;
}
