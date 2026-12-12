import type { ComponentType } from "react";
import { MapChart as RMapChart } from "@ui-organized/react-charts";
import { MapChart as SMapChart } from "@ui-organized/svelte-charts";
import { MapChart as VMapChart } from "@ui-organized/vue-charts";
import {
  MAP_PLACES,
  MAP_ROUTES,
  MAP_STOPS,
  MAP_TOPOLOGY,
  REGION_VISITS,
} from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const MAP = {
  label: "Visits",
  topology: MAP_TOPOLOGY,
  data: REGION_VISITS,
  index: "region",
  value: "visits",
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

const spec: ParitySpec = {
  component: "MapChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RMapChart {...(p as any)} />,
  svelte: SMapChart as unknown as ComponentType<any>,
  vue: VMapChart as unknown as ComponentType<any>,
  cases: [
    { name: "choropleth", props: MAP },
    { name: "table view", props: { ...MAP, defaultView: "table" } },
    {
      name: "labels, formats and a property match",
      props: {
        ...MAP,
        data: REGION_VISITS.map((row) => ({
          ...row,
          region: row.region === "N" ? "North" : row.region,
        })),
        match: "name",
        indexLabel: "Region",
        valueLabel: "Visits",
        valueFormat: { notation: "compact" },
      },
    },
    { name: "bubbles", props: { ...PLACES, variant: "bubble", lonLabel: "Lon", latLabel: "Lat" } },
    {
      name: "vectors",
      props: { ...PLACES, variant: "vectors", direction: "toward", directionLabel: "Toward" },
    },
    {
      name: "routes",
      props: {
        label: "Trips",
        topology: MAP_TOPOLOGY,
        variant: "routes",
        data: MAP_ROUTES,
        from: "from",
        to: "to",
        fromLabel: "From",
        toLabel: "To",
        places: MAP_STOPS,
        value: "trips",
        locale: "en-US",
      },
    },
    // Drawn in the plot, so the server render is the same frame and table.
    {
      name: "a globe, turned, with no graticule",
      props: { ...MAP, projection: "globe", center: [160, 0], graticule: false, object: "regions" },
    },
    { name: "a legend", props: { ...MAP, legend: true } },
    { name: "empty", props: { ...MAP, data: [] } },
    { name: "no keyboard", props: { ...MAP, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...MAP, tooltip: false } },
  ],
};

export default spec;
