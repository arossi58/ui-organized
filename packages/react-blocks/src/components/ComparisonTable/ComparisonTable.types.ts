import type { ReactElement, ReactNode } from "react";
import type { ButtonProps } from "@ui-organized/react";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** The button under a plan's name. */
export type ComparisonAction = BlockLink & {
  /** Defaults to `primary` on the highlighted plan and `secondary` on the rest. */
  intent?: ButtonProps["intent"];
};

/** One plan: a column of the table. */
export interface ComparisonPlan {
  /** A stable key, and what each feature's `values` are keyed by. */
  id: string;
  /** The plan's name, which heads its column. */
  name: ReactNode;
  /** A line under the name, such as who it is for or its price. */
  description?: ReactNode;
  /** A short label under the name, such as "Most popular". */
  badge?: ReactNode;
  /** A button under the name. */
  action?: ComparisonAction;
  /** Tints the plan's column and makes its button primary. Mark one plan at most. */
  highlighted?: boolean;
}

/** One feature: a row of the table. */
export interface ComparisonFeature {
  /** A stable key. */
  id: string;
  /** What the feature is, which heads its row. */
  label: ReactNode;
  /** A line under the label that explains it. */
  description?: ReactNode;
  /**
   * Each plan's value, keyed by plan id. `true` draws a check and `false` a
   * dash, each named in words for a screen reader; anything else, such as
   * "10 GB" or "Unlimited", is shown as it is. A plan with no value gets a dash.
   */
  values: Record<string, boolean | ReactNode>;
}

/** A run of features under a name, such as "Collaboration". */
export interface ComparisonGroup {
  /** A stable key. */
  id: string;
  /** The group's name, a row of its own above its features. */
  title?: ReactNode;
  features: ComparisonFeature[];
}

export interface ComparisonTableProps extends BlockSectionProps, BlockHeadingProps {
  /** The plans, in reading order: a column each. */
  plans: ComparisonPlan[];
  /** The features, in groups. A single group with no title is a plain list. */
  groups: ComparisonGroup[];
  /** What a screen reader hears for a check. Defaults to "Included". */
  includedLabel?: string;
  /** What a screen reader hears for a dash. Defaults to "Not included". */
  excludedLabel?: string;
  /**
   * The table's name, read before its rows, and the name of the group it
   * scrolls in. Defaults to the `title`; without either, the group is named
   * by `label`.
   */
  caption?: ReactNode;
  /** The scrolling group's name when there is no caption or title. Defaults to "Plan comparison". */
  label?: string;
  /** Whether the heading centres or starts at the edge. Defaults to `center`. */
  align?: BlockAlign;
  /** Content under the table, such as a note on taxes or a link to every feature. */
  footer?: ReactNode;
  /** A fallback for plan actions without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
