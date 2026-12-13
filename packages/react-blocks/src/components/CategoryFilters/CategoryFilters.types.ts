import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type {
  BlockCategoryFiltersVariant,
  BlockFilterGroupData,
  BlockFiltersValueData,
} from "@ui-organized/blocks-core";

/** One group of filters: checkboxes, radios or a range. */
export type CategoryFiltersGroup = BlockFilterGroupData;

/**
 * What is chosen, by group id: a `checkbox` group's ticked values, a `radio`
 * group's one value in a list, or a `range` group's `[low, high]`. A group
 * with nothing chosen is absent.
 */
export type CategoryFiltersValue = BlockFiltersValueData;

interface CategoryFiltersBaseProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "title" | "defaultValue" | "onChange"
> {
  /** The groups, in the order to show them. Each opens and closes, and starts open. */
  groups: CategoryFiltersGroup[];
  /** What is chosen, controlled. */
  value?: CategoryFiltersValue;
  /** What is chosen at first. Defaults to nothing, `{}`. */
  defaultValue?: CategoryFiltersValue;
  /**
   * Runs with the whole value whenever a filter changes. A range reports as
   * it is dragged, so hold a request back until the changes stop.
   */
  onFiltersChange?: (value: CategoryFiltersValue) => void;
  /** The panel's heading, and the Sheet's title, such as "Filters". */
  title: ReactNode;
  /** The title's heading level. Each group's is one below. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** The text of a button that clears every filter, shown while anything is chosen. */
  clearLabel?: ReactNode;
  /** Shows what is chosen as removable chips above the groups. Defaults to true. */
  showActive?: boolean;
  /**
   * What a screen reader calls a chip's remove button, with `{label}` for the
   * filter's own. Defaults to "Remove filter: {label}".
   */
  removeLabel?: string;
  /**
   * The count in the trigger in words, with `{count}`. Defaults to
   * "Active filters: {count}".
   */
  activeCountLabel?: string;
  /** What a screen reader calls a range's low slider. Defaults to "Minimum". */
  rangeMinLabel?: string;
  /** What a screen reader calls a range's high slider. Defaults to "Maximum". */
  rangeMaxLabel?: string;
  /**
   * How many results the filters leave, in the caller's words, such as "24
   * products". Shown at the Sheet's foot, and announced politely when it
   * changes.
   */
  resultsLabel?: string;
  /**
   * What the filters narrow, such as a ProductGrid. Given it, the block lays
   * it out beside the panel from 45rem, and under the trigger below that.
   */
  children?: ReactNode;
  /** The element to render instead of `<div>`. Its own children are replaced. */
  render?: ReactElement;
}

/** Always in place: nothing folds away, so there is no button or Sheet to name. */
interface CategoryFiltersInline {
  /**
   * `inline` keeps the panel in place at every width. `responsive` keeps it
   * in place where the block is 45rem wide or more, and narrower puts it in
   * a Sheet behind a button. Defaults to `responsive`.
   */
  variant: "inline";
  triggerLabel?: ReactNode;
  applyLabel?: ReactNode;
}

/** Folds behind a button into a Sheet where there isn't room. */
interface CategoryFiltersResponsive {
  variant?: Exclude<BlockCategoryFiltersVariant, "inline">;
  /** The text of the button that opens the Sheet, such as "Filters". */
  triggerLabel: ReactNode;
  /** The text of the button at the Sheet's foot that closes it, such as "Show results". */
  applyLabel: ReactNode;
}

export type CategoryFiltersProps = CategoryFiltersBaseProps &
  (CategoryFiltersInline | CategoryFiltersResponsive);
