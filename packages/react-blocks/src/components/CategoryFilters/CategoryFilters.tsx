import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  Accordion,
  Button,
  Checkbox,
  RadioGroup,
  Range,
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetTitle,
  SheetTrigger,
  Tag,
} from "@ui-organized/react";
import {
  activeFilterCountLabel,
  activeFilterFocusIndex,
  activeFilterKey,
  activeFilters,
  blockCategoryFiltersStyles,
  clearFilters,
  cx,
  filterGroupValues,
  filterOptionLabel,
  filterRange,
  filterValueLabel,
  removeActiveFilter,
  removeFilterLabel,
  setFilterRangeEnd,
  toggleFilterValue,
  type BlockActiveFilterData,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type {
  CategoryFiltersGroup,
  CategoryFiltersProps,
  CategoryFiltersValue,
} from "./CategoryFilters.types.js";

/** The panel in place, and the Sheet: each holds the filters, and focus stays in the one it was in. */
const SCOPE = ".block-category-filters__panel, .block-category-filters__sheet";
const TITLE = ".block-category-filters__title";
const CHIP_REMOVE = ".block-category-filters__chip .tag__remove";

/** Where focus goes once the control that had it has gone: a chip, or the title. */
interface FocusMove {
  scope: Element;
  /** A chip's position, or -1 for the title. */
  index: number;
}

/**
 * The filters beside a list of products: groups of checkboxes, radios and
 * ranges that open and close, with what is chosen shown as removable chips.
 *
 * `responsive` keeps the panel in place where the block is wide enough and
 * puts it in a Sheet behind a button where it isn't. Both are rendered, and
 * the block's own width shows one; the Sheet's content exists only while it
 * is open. The block filters nothing itself: it reports the value, and the
 * caller narrows the list and passes back how many are left.
 */
export const CategoryFilters = forwardRef<HTMLElement, CategoryFiltersProps>(
  function CategoryFilters(
    {
      groups,
      value,
      defaultValue,
      onFiltersChange,
      variant = "responsive",
      title,
      headingLevel = 2,
      triggerLabel,
      applyLabel,
      clearLabel,
      showActive = true,
      removeLabel = "Remove filter: {label}",
      activeCountLabel = "Active filters: {count}",
      rangeMinLabel = "Minimum",
      rangeMaxLabel = "Maximum",
      resultsLabel,
      children,
      render,
      className,
      ...props
    },
    ref,
  ) {
    const titleId = useId();
    const groupLevel = Math.min(headingLevel + 1, 6) as 2 | 3 | 4 | 5 | 6;
    const responsive = variant === "responsive";

    const [own, setOwn] = useState<CategoryFiltersValue>(() => defaultValue ?? {});
    const current = value ?? own;
    const active = activeFilters(groups, current);
    const count = active.length;

    const change = (next: CategoryFiltersValue) => {
      if (next === current) return;
      if (value === undefined) setOwn(next);
      onFiltersChange?.(next);
    };

    const [open, setOpen] = useState(false);

    // A removed chip and a pressed "clear" both take the focused button away
    // with them. Focus moves to the chip that took its place, or to the title.
    const move = useRef<FocusMove | null>(null);
    useEffect(() => {
      const pending = move.current;
      if (!pending) return;
      move.current = null;
      const chips = pending.scope.querySelectorAll<HTMLElement>(CHIP_REMOVE);
      const target =
        (pending.index >= 0 ? chips[pending.index] : undefined) ??
        pending.scope.querySelector<HTMLElement>(TITLE);
      target?.focus();
    });

    const remove = (
      event: MouseEvent<HTMLButtonElement>,
      chip: BlockActiveFilterData,
      at: number,
    ) => {
      const scope = event.currentTarget.closest(SCOPE);
      if (scope) move.current = { scope, index: activeFilterFocusIndex(count - 1, at) };
      change(removeActiveFilter(current, groups, chip));
    };

    const clear = (event: MouseEvent<HTMLElement>) => {
      const scope = event.currentTarget.closest(SCOPE);
      if (scope) move.current = { scope, index: -1 };
      change(clearFilters());
    };

    // Said after a change, never on the first render: the region starts empty,
    // so a server render and the first client render agree.
    const [announcement, setAnnouncement] = useState("");
    const lastResults = useRef(resultsLabel);
    useEffect(() => {
      if (lastResults.current === resultsLabel) return;
      lastResults.current = resultsLabel;
      setAnnouncement(resultsLabel ?? "");
    }, [resultsLabel]);

    const control = (group: CategoryFiltersGroup): ReactNode => {
      if (group.type === "range") {
        const [low, high] = filterRange(group, current);
        const format = (amount: number) => filterValueLabel(group.valueLabel, amount);
        return (
          <div className="block-category-filters__range">
            <Range
              aria-label={rangeMinLabel}
              size="sm"
              min={group.min}
              max={group.max}
              step={group.step}
              value={low}
              formatValue={format}
              onValueChange={(next) => change(setFilterRangeEnd(current, group, "low", next))}
            />
            <Range
              aria-label={rangeMaxLabel}
              size="sm"
              min={group.min}
              max={group.max}
              step={group.step}
              value={high}
              formatValue={format}
              onValueChange={(next) => change(setFilterRangeEnd(current, group, "high", next))}
            />
          </div>
        );
      }
      const chosen = filterGroupValues(group, current);
      if (group.type === "radio") {
        return (
          <RadioGroup
            className="block-category-filters__options"
            aria-label={group.label}
            options={group.options.map((option) => ({
              value: option.value,
              label: filterOptionLabel(option),
              disabled: option.disabled,
            }))}
            // An empty value is no option's, so nothing is chosen.
            value={chosen[0] ?? ""}
            onValueChange={(next) => change(toggleFilterValue(current, group, next, true))}
          />
        );
      }
      return (
        <ul className="block-category-filters__options">
          {group.options.map((option) => (
            <li key={option.value} className="block-category-filters__option">
              <Checkbox
                label={filterOptionLabel(option)}
                checked={chosen.includes(option.value)}
                disabled={option.disabled}
                onCheckedChange={(on) =>
                  change(toggleFilterValue(current, group, option.value, on))
                }
              />
            </li>
          ))}
        </ul>
      );
    };

    const clearButton = clearLabel != null && count > 0 && (
      <Button intent="ghost" size="sm" className="block-category-filters__clear" onClick={clear}>
        {clearLabel}
      </Button>
    );

    // Drawn in the panel and, while it is open, in the Sheet.
    const body = (
      <div className="block-category-filters__body">
        {showActive && count > 0 && (
          <ul className="block-category-filters__active">
            {active.map((chip, at) => (
              <li key={activeFilterKey(chip)} className="block-category-filters__chip">
                <Tag
                  variant="neutral"
                  appearance="subtle"
                  removeLabel={removeFilterLabel(removeLabel, chip.label)}
                  onRemove={(event) => remove(event, chip, at)}
                >
                  {chip.label}
                </Tag>
              </li>
            ))}
          </ul>
        )}
        <Accordion
          className="block-category-filters__groups"
          size="sm"
          headingLevel={groupLevel}
          defaultValue={groups.map((group) => group.id)}
          items={groups.map((group) => ({
            value: group.id,
            title: group.label,
            content: control(group),
          }))}
        />
      </div>
    );

    const content = (
      <div className="block-category-filters__layout">
        {responsive && (
          <div className="block-category-filters__bar">
            <SheetTrigger className="btn btn--secondary btn--md block-category-filters__trigger">
              {triggerLabel}
              {count > 0 && (
                <Tag
                  className="block-category-filters__count"
                  variant="brand"
                  size="sm"
                  shape="pill"
                >
                  <span aria-hidden="true">{count}</span>
                  <span className="block-category-filters__sr">
                    {activeFilterCountLabel(activeCountLabel, count)}
                  </span>
                </Tag>
              )}
            </SheetTrigger>
          </div>
        )}
        <div className="block-category-filters__panel" role="group" aria-labelledby={titleId}>
          <div className="block-category-filters__header">
            {createElement(
              `h${headingLevel}`,
              {
                id: titleId,
                className: "block-category-filters__title text-strong-heading-small",
                tabIndex: -1,
              },
              title,
            )}
            {clearButton}
          </div>
          {body}
        </div>
        {resultsLabel !== undefined && (
          <p className="block-category-filters__status" role="status">
            {announcement}
          </p>
        )}
        {children != null && <div className="block-category-filters__content">{children}</div>}
        {responsive && open && (
          <SheetContent side="start" size="sm" className="block-category-filters__sheet">
            <SheetTitle className="block-category-filters__title" tabIndex={-1}>
              {title}
            </SheetTitle>
            {body}
            <SheetFooter className="block-category-filters__footer">
              {resultsLabel !== undefined && (
                <p
                  className="block-category-filters__results text-default-body-medium"
                  role="status"
                >
                  {resultsLabel}
                </p>
              )}
              {clearButton}
              <SheetClose className="btn btn--primary btn--md block-category-filters__apply">
                {applyLabel}
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        )}
      </div>
    );

    return renderHost(
      "div",
      render,
      {
        ...props,
        className: cx(
          blockCategoryFiltersStyles({ variant, content: children != null }),
          className,
        ),
        ref: ref as never,
      },
      responsive ? (
        <Sheet open={open} onOpenChange={setOpen}>
          {content}
        </Sheet>
      ) : (
        content
      ),
    );
  },
);
