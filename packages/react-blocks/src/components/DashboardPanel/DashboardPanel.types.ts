import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type {
  BlockDashboardPanelPadding,
  BlockDashboardPanelState,
  BlockDashboardRangeControl,
  BlockPanelStatData,
  BlockRangeOptionData,
} from "@ui-organized/blocks-core";

/** A headline figure in a DashboardPanel's header. */
export interface DashboardPanelStat extends Omit<BlockPanelStatData, "label" | "value" | "change"> {
  /** What the figure measures. A string, because it keys the list. */
  label: string;
  /** The figure, formatted. */
  value: ReactNode;
  /** How it moved, formatted, such as "+12%". */
  change?: ReactNode;
}

/** A DashboardPanel's range control: its choices, and its accessible name. */
export interface DashboardPanelRange {
  /** The choices, such as "7 days", "30 days" and "12 months". */
  options: BlockRangeOptionData[];
  /** The control's accessible name, such as "Period". Not drawn. */
  label: string;
}

export interface DashboardPanelProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /**
   * What the panel shows, as a heading at `headingLevel`. It also names the
   * panel, unless `aria-label` or `aria-labelledby` does.
   */
  title: ReactNode;
  /** A line under the title, such as what the figures compare against. */
  description?: ReactNode;
  /** The title's heading level. Defaults to 3: a panel sits under a page's sections. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Buttons at the end of the header, such as a menu or an export button. */
  actions?: ReactNode;
  /** Headline figures under the title, each a label, a value and how it moved. */
  stats?: DashboardPanelStat[];
  /**
   * The hidden word read before a figure's change, for each way it can move.
   * Defaults to "Up", "Down" and "No change".
   */
  changeLabels?: Partial<Record<"up" | "down" | "flat", string>>;
  /** A control in the header that picks the period the panel covers. */
  range?: DashboardPanelRange;
  /** The chosen range, when the page holds it. Pair it with `onRangeChange`. */
  rangeValue?: string;
  /** The range chosen at first, when the panel holds it. Defaults to the first option. */
  defaultRangeValue?: string;
  /** Runs with the range the reader picks. Load the panel's data from here. */
  onRangeChange?: (value: string) => void;
  /**
   * `segmented` draws every choice side by side; `select` folds them into a
   * menu, for more than three or four. Defaults to `segmented`.
   */
  rangeControl?: BlockDashboardRangeControl;
  /** The body: the page's own chart, table or list. Not rendered unless `state` is `ready`. */
  children?: ReactNode;
  /**
   * What the body shows: `children` (`ready`), the `loading` slot or a
   * skeleton, the `empty` slot, or the `error` slot. Defaults to `ready`.
   */
  state?: BlockDashboardPanelState;
  /** The body while `loading`, in place of the default skeleton. */
  loading?: ReactNode;
  /** The body when `empty`, such as an EmptyState. */
  empty?: ReactNode;
  /** The body on `error`, such as an Alert with a way to try again. */
  error?: ReactNode;
  /** The default skeleton's height. A number is pixels. Defaults to 15rem. */
  skeletonHeight?: number | string;
  /** Under the body, past a rule: a "View all" link or a legend. */
  footer?: ReactNode;
  /**
   * The body's inline padding. `none` lets a table run to the card's edges.
   * Defaults to `md`.
   */
  padding?: BlockDashboardPanelPadding;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
