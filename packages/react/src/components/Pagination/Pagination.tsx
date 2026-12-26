import { useEffect, useLayoutEffect, useRef } from "react";
import { clsx } from "clsx";
import {
  defaultPaginationCompactLabel,
  fitPagination,
  getPageItems,
  withEllipsisPages,
  type PageItem,
} from "@ui-organized/core";
import { Button } from "../Button/index.js";
import { Menu, MenuTrigger, MenuContent, MenuItem } from "../Menu/index.js";
import type { PaginationProps } from "./Pagination.types.js";
import "@ui-organized/core/components/Pagination/Pagination.css";
import { glyph } from "../../icons/glyph.js";
import { forwardRefNamed } from "../../utils/forwardRefNamed.js";
import { useComposedRefs } from "../../utils/composeRefs.js";

/** Layout effects warn during server rendering, where there is nothing to measure. */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Page links with previous and next. `ref` reaches the `<nav>`. */
export const Pagination = /* @__PURE__ */ forwardRefNamed<HTMLElement, PaginationProps>(
  "Pagination",
  function Pagination(
    {
      page,
      count,
      onPageChange,
      siblingCount = 1,
      boundaryCount = 1,
      showPrevNext = true,
      compactLabel = defaultPaginationCompactLabel,
      className,
      ...props
    },
    ref,
  ) {
    const items = withEllipsisPages(getPageItems(page, count, siblingCount, boundaryCount));
    const navRef = useRef<HTMLElement>(null);
    const composedRef = useComposedRefs(navRef, ref);

    // Every page number, or the compact form when they do not fit: decided
    // again after each render, since the page and the count change the row,
    // and whenever the row's room changes.
    useIsomorphicLayoutEffect(() => {
      if (navRef.current) fitPagination(navRef.current);
    });
    useIsomorphicLayoutEffect(() => {
      const nav = navRef.current;
      if (!nav || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => fitPagination(nav));
      observer.observe(nav);
      return () => observer.disconnect();
    }, []);

    return (
      <nav
        ref={composedRef}
        aria-label="Pagination"
        className={clsx("pagination", className)}
        {...props}
      >
        <ul className="pagination__list">
          {showPrevNext && (
            <li>
              <Button
                intent="ghost"
                icon={glyph("chevron-left")}
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                aria-label="Previous page"
              />
            </li>
          )}
          {items.map((item, index) => (
            <li key={typeof item === "number" ? item : `ellipsis-${index}`}>
              {typeof item === "number" ? (
                <button
                  type="button"
                  className="pagination__page text-default-body-medium"
                  onClick={() => onPageChange(item)}
                  aria-current={item === page ? "page" : undefined}
                  aria-label={`Go to page ${item}`}
                >
                  {item}
                </button>
              ) : (
                <Menu>
                  <MenuTrigger
                    render={
                      <button
                        type="button"
                        className="pagination__ellipsis"
                        aria-label={`Jump to a page between ${item.pages[0]} and ${item.pages[item.pages.length - 1]}`}
                      >
                        <span aria-hidden="true">…</span>
                      </button>
                    }
                  />
                  <MenuContent className="pagination__ellipsis-menu">
                    {item.pages.map((hiddenPage) => (
                      <MenuItem
                        key={hiddenPage}
                        value={String(hiddenPage)}
                        onSelect={() => onPageChange(hiddenPage)}
                      >
                        {hiddenPage}
                      </MenuItem>
                    ))}
                  </MenuContent>
                </Menu>
              )}
            </li>
          ))}
          {/* Shown only in the compact form, in place of the numbers. */}
          <li className="pagination__status text-default-body-medium">
            {compactLabel(page, count)}
          </li>
          {showPrevNext && (
            <li>
              <Button
                intent="ghost"
                icon={glyph("chevron-right")}
                onClick={() => onPageChange(page + 1)}
                disabled={page >= count}
                aria-label="Next page"
              />
            </li>
          )}
        </ul>
      </nav>
    );
  },
);
