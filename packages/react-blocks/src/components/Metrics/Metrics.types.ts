import type { ReactElement, ReactNode } from "react";
import type { StatProps } from "@ui-organized/react";
import type { BlockMetricsVariant } from "@ui-organized/blocks-core";
import type { BlockAlign, BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** One number in a Metrics block, drawn as a Stat. */
export interface MetricItem {
  /** A stable key. Defaults to the label when that is a string. */
  id?: string;
  /** What the number measures, such as "Teams on board". */
  label: ReactNode;
  /** The number, already formatted for the reader, such as "12,400" or "99.9%". */
  value: ReactNode;
  /** How it has moved, already formatted, such as "+18%". */
  delta?: ReactNode;
  /** Which way it moved. Draws the arrow, and sets the default sentiment. */
  trend?: StatProps["trend"];
  /**
   * Whether the change is good news. Defaults from `trend`: up is positive,
   * down negative. Set it for a number where up is bad, such as a wait time.
   */
  sentiment?: StatProps["sentiment"];
  /** What a screen reader hears before the delta. Defaults to "Increase", "Decrease" or "No change". */
  trendLabel?: string;
  /** A line under the number, such as "since launch" or what the delta compares against. */
  description?: ReactNode;
}

export interface MetricsProps extends BlockSectionProps, BlockHeadingProps {
  /** The numbers, in reading order. */
  items: MetricItem[];
  /**
   * The columns at the section's widest: two side by side from sm, all of them
   * from md. Defaults to one per item, from two to four.
   */
  columns?: 2 | 3 | 4;
  /** `plain` sets each number on the section, `cards` puts each in a Card. Defaults to `plain`. */
  variant?: BlockMetricsVariant;
  /** Whether the heading and the numbers centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Content under the numbers, such as a SectionFooter with a source or a link. */
  footer?: ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
