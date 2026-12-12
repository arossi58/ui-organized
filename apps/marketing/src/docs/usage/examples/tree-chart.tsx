import { TreeChart } from "@ui-organized/react-charts";
import { HELP_SECTIONS, HELP_TITLES } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const HELP = {
  label: "Help center articles",
  description: "Each article under its section, with its views in November",
  index: "page",
  value: "views",
  indexLabel: "Page",
  parentLabel: "Section",
  valueLabel: "Views",
  height: 260,
  locale: "en-US",
} as const;

export const treeChartExamples: UsageExampleSet = {
  orientation: {
    layout: "padded",
    Do: () => <TreeChart {...HELP} data={HELP_SECTIONS} />,
    // Ten articles on one level: ten boxes in one row, too narrow for any name.
    Dont: () => <TreeChart {...HELP} data={HELP_SECTIONS} orientation="vertical" />,
  },

  names: {
    layout: "padded",
    Do: () => <TreeChart {...HELP} data={HELP_SECTIONS} />,
    // Titles for names: the longest are cut short to fit.
    Dont: () => <TreeChart {...HELP} data={HELP_TITLES} />,
  },
};
