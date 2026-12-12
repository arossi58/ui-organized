import type { BrowserScenario } from "./scenario.js";
import {
  MAP_PLACES,
  MAP_ROUTES,
  MAP_STOPS,
  MAP_TOPOLOGY,
  REGION_VISITS,
} from "../../src/fixtures/chartFixture.js";

/**
 * Map chart scenarios.
 *
 * The plot is drawn by charts-core's one Unovis mount in every library, so a
 * drawn map is compared whole, SVG included: the first frame is drawn without
 * animation, and every path is rounded to 0.01px. After an interaction the
 * marks move, so those scenarios compare the frame and leave the plot out.
 */

const MAP = {
  label: "Visits",
  topology: MAP_TOPOLOGY,
  data: REGION_VISITS,
  index: "region",
  indexLabel: "Region",
  value: "visits",
  valueLabel: "Visits",
  locale: "en-US",
};
const PLACES = {
  label: "Places",
  topology: MAP_TOPOLOGY,
  data: MAP_PLACES,
  index: "place",
  value: "value",
  locale: "en-US",
};
const drawn = (target: string) => ({ do: "wait", target: `.chart__plot ${target}` }) as const;

const scenarios: BrowserScenario[] = [
  {
    component: "MapChart",
    name: "choropleth, drawn",
    props: MAP,
    steps: [drawn(".chart__map-area")],
    regions: ["#mount"],
  },
  {
    component: "MapChart",
    name: "bubbles, drawn",
    props: { ...PLACES, variant: "bubble" },
    steps: [drawn(".chart__map-point")],
    regions: ["#mount"],
  },
  {
    component: "MapChart",
    name: "routes, drawn",
    props: {
      label: "Trips",
      topology: MAP_TOPOLOGY,
      variant: "routes",
      data: MAP_ROUTES,
      from: "from",
      to: "to",
      places: MAP_STOPS,
      value: "trips",
      locale: "en-US",
    },
    steps: [drawn(".chart__map-route")],
    regions: ["#mount"],
  },
  {
    component: "MapChart",
    name: "vectors, drawn",
    props: { ...PLACES, variant: "vectors", direction: "toward" },
    steps: [drawn(".chart__map-vector")],
    regions: ["#mount"],
  },
  {
    component: "MapChart",
    name: "a globe, drawn",
    props: { ...MAP, projection: "globe", center: [-5, 5] },
    steps: [drawn(".chart__map-sphere")],
    regions: ["#mount"],
  },
  // A step from the keyboard draws at once, but the readout's place depends
  // on layout, so the frame is compared, with the live region saying the
  // region, and the readout only has to show wherever React's does.
  {
    component: "MapChart",
    name: "the keyboard steps to the last region",
    props: MAP,
    steps: [
      drawn(".chart__map-area"),
      { do: "focus", target: ".chart__focus" },
      { do: "press", key: "End" },
      { do: "wait", target: ".chart__plot[data-active]" },
    ],
    regions: ["#mount"],
    exclude: ".chart__plot",
    visibilityMatches: [".chart-readout", ".chart__mark--active"],
  },
];

export default scenarios;
