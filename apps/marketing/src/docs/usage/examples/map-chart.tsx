import { worldCountries } from "@ui-organized/charts-core/maps";
import { MapChart } from "@ui-organized/react-charts";
import {
  ALL_REGION_ROUTES,
  CITY_TEAMS,
  CITY_TEAMS_BY_COUNTRY,
  COUNTRY_CONVERSION,
  COUNTRY_TEAMS,
  REGION_PLACES,
  REGION_ROUTES,
} from "./chartSamples";
import type { UsageExampleSet } from "./types";

const COUNTRIES = {
  topology: worldCountries,
  index: "country",
  match: "name",
  height: 180,
  locale: "en-US",
} as const;

const ROUTES = {
  label: "Replication between regions",
  description: "GB a day",
  topology: worldCountries,
  object: "land",
  variant: "routes",
  from: "from",
  to: "to",
  places: REGION_PLACES,
  value: "gb",
  valueLabel: "GB a day",
  height: 180,
  locale: "en-US",
} as const;

export const mapChartExamples: UsageExampleSet = {
  rates: {
    layout: "padded",
    Do: () => (
      <MapChart
        {...COUNTRIES}
        label="Trial conversion by country"
        description="Share of trials that went on to pay"
        data={COUNTRY_CONVERSION}
        value="rate"
        valueLabel="Conversion"
        valueFormat={{ style: "percent" }}
      />
    ),
    // Teams follow how big a country is: Russia, China and the US come out darkest.
    Dont: () => (
      <MapChart
        {...COUNTRIES}
        label="Teams by country"
        data={COUNTRY_TEAMS}
        value="teams"
        valueLabel="Teams"
      />
    ),
  },

  bubbles: {
    layout: "padded",
    Do: () => (
      <MapChart
        label="Teams by city"
        topology={worldCountries}
        variant="bubble"
        data={CITY_TEAMS}
        index="city"
        value="teams"
        valueLabel="Teams"
        height={180}
        locale="en-US"
      />
    ),
    // Two cities' teams paint the whole United States, coast to coast.
    Dont: () => (
      <MapChart
        {...COUNTRIES}
        label="Teams by city"
        data={CITY_TEAMS_BY_COUNTRY}
        value="teams"
        valueLabel="Teams"
      />
    ),
  },

  routes: {
    layout: "padded",
    Do: () => <MapChart {...ROUTES} data={REGION_ROUTES} />,
    // Every pair of nine regions, both ways: 72 arcs over each other.
    Dont: () => <MapChart {...ROUTES} data={ALL_REGION_ROUTES} />,
  },
};
