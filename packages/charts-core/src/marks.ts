/**
 * The mark specs every chart follows, in one place.
 *
 * Data is the only loud thing on a chart. Bars are capped, not stretched to
 * fill their band, and rounded only at the data end so they still read as
 * growing from the baseline. Lines are thin. The area under a line is a wash,
 * not a block. Neighbouring marks are separated by a gap in the surface colour,
 * never by a drawn border, which would add ink that is not data.
 *
 * The px values feed Unovis config; the CSS twins (gap strokes, round joins,
 * the grid) live in `styles/vis.css`. These are how much ink the data gets, so
 * they are fixed. What a theme can change (bar and slice corners, plot padding,
 * label type) is read from its tokens instead: `theme.ts`.
 */
export const CHART_MARKS = {
  /** A bar or column is never thicker than this, whatever the band. */
  barMaxWidth: 24,
  lineWidth: 2,
  /** The area under a line, as a fraction of the series colour. */
  areaOpacity: 0.1,
  /** A line's range (`bands`): a tint of the series a step stronger than the wash, so it reads as a span, not a fill. */
  bandOpacity: 0.16,
  /** A point on a line, and a line's end dot: 8px across, inside a 2px ring in the surface colour (vis.css). */
  pointRadius: 4,
  /**
   * A scatter chart's point, 10px across inside the same 2px surface ring: a
   * step bigger than a line's, because on a scatter the points are all the ink.
   */
  scatterPointSize: 10,
  /**
   * A bubble's diameter at the largest size value, and the least any bubble
   * shrinks to. Between them a bubble's area, not its width, is in proportion
   * to its value, so a value twice another's draws twice the ink.
   */
  bubbleMaxSize: 32,
  bubbleMinSize: 4,
  /** A dumbbell's bar between its dots: wider than a line, so it reads as the span between them. */
  dumbbellWidth: 4,
  /** How far from a point the pointer still reads it: points are small, and a scatter's readout should not need a steady hand. */
  pointHitRadius: 16,
  /** Donut ring thickness, and the gap between slices in radians. */
  donutArcWidth: 24,
  donutPadAngle: 0.02,
  /** Grouped bars: the gap between groups, as a band fraction. Bars within a group touch, separated by the surface stroke. */
  groupPadding: 0.2,
  /** The widest a category label on a horizontal bar chart grows before it wraps, at a 10px caption; it scales with the theme's. */
  categoryLabelWidth: 160,
  /** Animation, when motion is allowed. */
  duration: 400,
} as const;

/** Default plot heights, in px. The box keeps this height before Unovis mounts, so nothing shifts. */
export const CHART_HEIGHT = 240;
export const SPARKLINE_HEIGHT = 32;
