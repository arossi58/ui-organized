import type { ComponentType } from "react";
import { NetworkChart as RNetworkChart } from "@ui-organized/react-charts";
import { NetworkChart as SNetworkChart } from "@ui-organized/svelte-charts";
import { NetworkChart as VNetworkChart } from "@ui-organized/vue-charts";
import { REVIEW_LINKS, REVIEW_PEOPLE } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const NETWORK = {
  label: "Reviews",
  data: REVIEW_PEOPLE,
  links: REVIEW_LINKS,
  index: "name",
  group: "team",
  source: "from",
  target: "to",
  value: "reviews",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "NetworkChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RNetworkChart {...(p as any)} />,
  svelte: SNetworkChart as unknown as ComponentType<any>,
  vue: VNetworkChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: NETWORK },
    { name: "table view", props: { ...NETWORK, defaultView: "table" } },
    {
      name: "labels and formats",
      props: {
        ...NETWORK,
        indexLabel: "Person",
        groupLabel: "Team",
        valueLabel: "Reviews",
        linksLabel: "Reviewers",
        linkedToLabel: "Reviewed with",
        valueFormat: { notation: "compact" },
      },
    },
    { name: "no group", props: { ...NETWORK, group: undefined } },
    { name: "no value", props: { ...NETWORK, value: undefined } },
    {
      name: "rows left out",
      props: {
        ...NETWORK,
        data: [...REVIEW_PEOPLE, { name: "Vinny", team: "Docs" }, { team: "Docs" }],
        links: [
          ...REVIEW_LINKS,
          { from: "Vinny", to: "Zed", reviews: 1 },
          { from: "Meadow", to: "Meadow", reviews: 1 },
          { from: "Tony", to: "Vinny", reviews: 1 },
        ],
      },
    },
    { name: "a hidden group", props: { ...NETWORK, defaultHiddenSeries: ["Docs"] } },
    { name: "no legend", props: { ...NETWORK, legend: false } },
    { name: "empty", props: { ...NETWORK, data: [] } },
    { name: "no keyboard", props: { ...NETWORK, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...NETWORK, tooltip: false } },
  ],
};

export default spec;
