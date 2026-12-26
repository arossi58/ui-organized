import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Tabs as ArkTabs } from "@ark-ui/react";
import { clsx } from "clsx";
import { tabsStyles } from "@ui-organized/core";
import {
  NO_INLINE_SCROLL,
  createInlineScroller,
  type InlineScrollState,
  type InlineScroller,
} from "@ui-organized/core/inline-scroll";
import { Icon } from "../Icon/index.js";
import { Tag } from "../Tag/index.js";
import { glyph } from "../../icons/glyph.js";
import type { TabsProps } from "./Tabs.types.js";
import "@ui-organized/core/components/Tabs/Tabs.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Tabs({
  tabs,
  value,
  defaultValue,
  onValueChange,
  orientation = "horizontal",
  size = "default",
  variant = "underline",
  className,
}: TabsProps) {
  // Zag tabs are keyed by string; coerce at the boundary so numeric tab values
  // keep working.
  const resolvedDefault =
    defaultValue != null
      ? String(defaultValue)
      : tabs[0] != null
        ? String(tabs[0].value)
        : undefined;

  // A horizontal list wider than the header scrolls, with a button at each end.
  // core's `createInlineScroller` measures and scrolls; this renders its state.
  const headerRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<InlineScroller | null>(null);
  const [scroll, setScroll] = useState<InlineScrollState>(NO_INLINE_SCROLL);
  const horizontal = orientation === "horizontal";

  // Before paint, so a list that mounts overflowing is drawn with its buttons.
  useIsomorphicLayoutEffect(() => {
    const header = headerRef.current;
    const list = header?.querySelector<HTMLElement>(".tabs__list");
    if (!horizontal || !header || !list) {
      setScroll(NO_INLINE_SCROLL);
      return;
    }
    const scroller = createInlineScroller({ frame: header, row: list, onChange: setScroll });
    scrollerRef.current = scroller;
    return () => {
      scroller.destroy();
      scrollerRef.current = null;
    };
  }, [horizontal]);

  // Once the list scrolls, the selected tab is in view: on mount, and whenever
  // the header narrows past the tabs. A tab reached by keyboard or click is
  // brought into view by the scroller itself, as it takes focus.
  useIsomorphicLayoutEffect(() => {
    if (!scroll.overflowing) return;
    scrollerRef.current?.reveal(
      headerRef.current?.querySelector('.tabs__tab[aria-selected="true"]'),
    );
  }, [scroll.overflowing]);

  const scrollButton = (direction: "start" | "end") => (
    <button
      type="button"
      className="tabs__scroll-button"
      data-direction={direction}
      tabIndex={-1}
      aria-hidden="true"
      hidden={!scroll.overflowing}
      disabled={direction === "start" ? !scroll.canScrollStart : !scroll.canScrollEnd}
      // Focus stays where it was: a button out of the tab order is not
      // somewhere a keyboard can carry on from.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => scrollerRef.current?.scrollBy(direction === "start" ? -1 : 1)}
    >
      <Icon name={glyph(direction === "start" ? "chevron-left" : "chevron-right")} size={16} />
    </button>
  );

  return (
    <ArkTabs.Root
      value={value != null ? String(value) : undefined}
      defaultValue={resolvedDefault}
      onValueChange={onValueChange ? (details) => onValueChange(details.value) : undefined}
      orientation={orientation}
      className={clsx(tabsStyles({ orientation, size, variant }), className)}
    >
      <div
        ref={headerRef}
        className="tabs__header"
        data-overflowing={scroll.overflowing ? "" : undefined}
      >
        {scrollButton("start")}
        <ArkTabs.List className="tabs__list">
          {tabs.map((tab) => (
            <ArkTabs.Trigger
              key={tab.value}
              value={String(tab.value)}
              disabled={tab.disabled}
              className="tabs__tab text-emphasis-body-large"
            >
              {tab.label}
              {tab.count != null && (
                <Tag variant="neutral" appearance="subtle" shape="pill" size="sm" className="tabs__count">
                  {tab.count}
                </Tag>
              )}
            </ArkTabs.Trigger>
          ))}
        </ArkTabs.List>
        {scrollButton("end")}
      </div>
      <div className="tabs__panels">
        {tabs.map((tab) => (
          <ArkTabs.Content key={tab.value} value={String(tab.value)} className="tabs__panel">
            {tab.content}
          </ArkTabs.Content>
        ))}
      </div>
    </ArkTabs.Root>
  );
}
