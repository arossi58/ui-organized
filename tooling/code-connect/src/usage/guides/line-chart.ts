import type { UsageGuide } from "../types.js";

/** The four accessibility notes every framed chart shares. */
export const CHART_ACCESSIBILITY = [
  "The figure is named by its label; screen readers get a real table of the same data, and the table toggle shows it on screen.",
  "Each legend entry is a toggle button that says whether its series is shown.",
  "The plot is one tab stop: the arrow keys, Home and End step through its readouts, each step is announced, Enter pins one and Escape clears it.",
  "Colour never carries meaning alone: every series is named in the legend, the hover readout and the table.",
];

/**
 * The shared notes for a chart that can zoom: the keyboard note names the zoom
 * keys, so the list stays at four.
 */
export const ZOOM_CHART_ACCESSIBILITY = [
  CHART_ACCESSIBILITY[0]!,
  CHART_ACCESSIBILITY[1]!,
  "The plot is one tab stop: the arrow keys step through its readouts; with zoom on, plus and minus zoom, 0 shows every row, and each range is announced.",
  CHART_ACCESSIBILITY[3]!,
];

/** The do and don't every zoomable chart shares. */
export const ZOOM_GUIDANCE = {
  do: "Turn on zoom when the rows are too many to read at once, and start from the stretch that matters with a default range.",
  dont: "Turn on zoom for a dozen rows, which adds a brush strip and nothing the reader needs.",
};

export const lineChartUsage: UsageGuide = {
  slug: "line-chart",
  codeName: "LineChart",
  summary:
    "Values over an ordered index, usually time, drawn as one thin line per series. Points and end labels make it a slope or a rank chart, and a band shows a forecast's range. Hovering reads every series at that point, and a table view holds the same numbers.",
  useWhen: [
    "The reader needs to see how values change over time or another ordered index.",
    "A few series are compared across the same periods.",
    "The shape of the trend matters more than any single value.",
    "Several series change between two points, or swap ranks over time: a slope or a bump chart, each line named at its end.",
    "A forecast or an estimate is shown with the range it may fall in.",
  ],
  avoid: [
    {
      text: "For one number that matters on its own, which reads faster as a stat.",
      instead: ["stat"],
    },
    {
      text: "For amounts compared across categories with no order, which bars show more clearly.",
      instead: ["bar-chart"],
    },
    {
      text: "For more than fourteen series, which run out of distinct colours; split them across several charts that share a syncId, so their cursors move together.",
    },
    {
      text: "For values that update on their own, unless a control beside the chart pauses them; keep a live chart to its latest rows.",
    },
    {
      text: "For a long run of rows squeezed into one view; turn on zoom so the reader can pick the stretch to read.",
    },
  ],
  guidance: [
    {
      do: "Label the chart with what is measured and over what span.",
      dont: "Use a generic label such as Chart, so the reader has to work out what is plotted.",
      example: "label",
    },
    {
      do: "Keep to a few series, with the one that matters most first.",
      dont: "Plot every series available, so the lines tangle and no colour stands for anything.",
      example: "series",
    },
    {
      do: "Format values with their unit, so the axis, the readout and the table all say what they count.",
      dont: "Show bare numbers that leave the reader to guess the unit.",
      example: "format",
    },
    {
      do: "Mark a target or a normal range as a reference, named for what it marks.",
      dont: "Draw a target as another series, which takes a colour and a legend entry as if it were data.",
      example: "reference",
    },
    {
      do: "Draw a forecast's range as a band around its line, named for what it holds.",
      dont: "Draw the range's bounds as two more series, which take colours and legend entries as if they were data.",
      example: "range",
    },
  ],
  accessibility: ZOOM_CHART_ACCESSIBILITY,
  content: [
    "Write the label in sentence case, without a trailing colon.",
    "Put the unit or the period in the description, such as 2026, in US dollars.",
    "Name series the way readers know them, not by their field names.",
    "Name a reference for what it marks, such as Target, since the axis already says its value.",
    "Name a band for what it holds, such as 80% interval: the readout and the table list it by that name.",
    "With `exportable`, a saved file is named after the label (revenue-by-month.svg), so keep the label short or set `exportFilename`.",
  ],
  related: [
    { slug: "area-chart", when: "the volume under the line matters as much as its shape." },
    { slug: "bar-chart", when: "values are compared across categories rather than over time." },
    { slug: "stat", when: "one number tells the story." },
  ],
};
