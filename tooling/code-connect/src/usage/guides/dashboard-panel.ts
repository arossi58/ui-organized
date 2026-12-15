import type { UsageGuide } from "../types.js";

export const dashboardPanelUsage: UsageGuide = {
  slug: "dashboard-panel",
  codeName: "DashboardPanel",
  summary:
    "One card of a dashboard: a title, a control that picks the period, a few headline figures and a body that holds your own chart, table or list. It shows a skeleton while loading and your own content when empty or failed.",
  useWhen: [
    "A dashboard is a grid of cards, and each should have the same header, states and spacing.",
    "A chart or table loads on its own, and needs loading, empty and error states of its own.",
    "The reader picks a period for one card without changing the rest of the page.",
  ],
  avoid: [
    {
      text: "A single number with no chart or table under it.",
      instead: ["stat"],
    },
    {
      text: "A plain container for content that has no title, range or loading state.",
      instead: ["card"],
    },
    {
      text: "A whole page with nothing to show.",
      instead: ["empty-state"],
    },
  ],
  guidance: [
    {
      do: "Title the panel with what it measures, and say what the figures compare against.",
      dont: "Use a placeholder title, or leave a change with nothing said about what it is measured from.",
      example: "plain-title",
    },
    {
      do: "Set `state` to `empty` and say why there is nothing, with a next step when there is one.",
      dont: "Leave the body blank, which reads as a chart that failed to draw.",
      example: "say-empty",
    },
    {
      do: "Set a change's `sentiment` when up is bad news, such as refunds or wait times.",
      dont: "Let a rising cost show in the success colour because its arrow points up.",
    },
    {
      do: "Match `skeletonHeight` to the body's real height, so the card holds its size when the data arrives.",
      dont: "Let the panel jump taller on load and push the rest of the grid down.",
    },
  ],
  accessibility: [
    "The panel is a section named by its title, so a screen reader can move between panels by landmark.",
    "While loading, the body is marked busy and your content is not rendered. The skeleton itself is hidden.",
    "A change is never colour alone: an arrow and a hidden word say which way it moved. Translate the words with `changeLabels`.",
    "The range control takes its accessible name from `range.label`, which is not drawn, so write it as a noun such as Period.",
  ],
  content: [
    "Keep range labels short and parallel, such as 7 days, 30 days and 12 months.",
    "Format every figure and change yourself: the panel shows the text it is given.",
  ],
  related: [
    { slug: "stat", when: "the card is one number and how it moved." },
    { slug: "card", when: "you need the surface without the header and states." },
    { slug: "skeleton", when: "you want a loading placeholder shaped like your own content." },
  ],
};
