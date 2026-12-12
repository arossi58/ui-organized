import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { MapChart } from "@ui-organized/react-charts";
import { worldCountries } from "@ui-organized/charts-core/maps";
import {
  DATA_REGIONS,
  REPLICATION,
  TEAMS_BY_CITY,
  TEXT_SIZE_ARG,
  TRIAL_CONVERSION,
  WINDS,
} from "../chartData";

const meta: Meta<typeof MapChart> = {
  title: "Components/Charts/Map Chart",
  component: MapChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Values across places, as filled areas, bubbles, routes or arrows on a map.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof MapChart>;

const PERCENT = { style: "percent" } as const;

/**
 * The world, for the Inspect story's args: the docs write it
 * `topology={worldCountries}` in their code, not as 100 KB of TopoJSON.
 */
const WORLD = { ...worldCountries, [Symbol.for("@ui-organized/code-source")]: "worldCountries" };

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Trial conversion by country",
    description: "Share of trial teams that went on to pay, last 12 months",
    topology: WORLD,
    data: TRIAL_CONVERSION,
    index: "country",
    indexLabel: "Country",
    match: "name",
    value: "rate",
    valueLabel: "Conversion",
    valueFormat: PERCENT,
    height: 300,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <MapChart {...args} />
    </Card>
  ),
};

/** A choropleth: each country filled by its rate from the sequential scale; a country with no data keeps the grey. */
export const Choropleth: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <MapChart
        textSize={textSize}
        label="Trial conversion by country"
        description="Share of trial teams that went on to pay, last 12 months"
        topology={worldCountries}
        data={TRIAL_CONVERSION}
        index="country"
        indexLabel="Country"
        match="name"
        value="rate"
        valueLabel="Conversion"
        valueFormat={PERCENT}
        height={300}
        locale="en-US"
      />
    </Card>
  ),
};

/** `variant="bubble"`: a circle at each city, its area in proportion to the count. */
export const BubbleMap: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <MapChart
        textSize={textSize}
        label="Teams by city"
        description="Teams on UI Organized in each city"
        topology={worldCountries}
        variant="bubble"
        data={TEAMS_BY_CITY}
        index="city"
        indexLabel="City"
        value="teams"
        valueLabel="Teams"
        height={300}
        locale="en-US"
      />
    </Card>
  ),
};

/** `variant="routes"`: a great-circle arc between two data regions, wider for more data. */
export const RouteMap: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <MapChart
        textSize={textSize}
        label="Replication between data regions"
        description="Data copied from one region to another, GB a day"
        topology={worldCountries}
        object="land"
        variant="routes"
        data={REPLICATION}
        from="from"
        to="to"
        fromLabel="From"
        toLabel="To"
        places={DATA_REGIONS}
        value="gb"
        valueLabel="GB a day"
        height={300}
        locale="en-US"
      />
    </Card>
  ),
};

/** `projection="globe"`: drag it, press Shift and an arrow key, or step to a country to turn it. */
export const Globe: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <MapChart
        textSize={textSize}
        label="Trial conversion by country"
        description="Share of trial teams that went on to pay, last 12 months"
        topology={worldCountries}
        projection="globe"
        center={[-30, 30]}
        data={TRIAL_CONVERSION}
        index="country"
        indexLabel="Country"
        match="name"
        value="rate"
        valueLabel="Conversion"
        valueFormat={PERCENT}
        height={320}
        locale="en-US"
      />
    </Card>
  ),
};

/** `variant="vectors"`: an arrow at each point, pointing where the wind blows, longer for a stronger wind. */
export const VectorField: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <MapChart
        textSize={textSize}
        label="Prevailing surface winds"
        description="Where the wind blows in each belt of latitude, m/s"
        topology={worldCountries}
        object="land"
        variant="vectors"
        data={WINDS}
        index="place"
        indexLabel="Place"
        direction="toward"
        directionLabel="Blowing toward"
        value="speed"
        valueLabel="Speed"
        valueFormat={{ style: "unit", unit: "meter-per-second", maximumFractionDigits: 1 }}
        height={300}
        locale="en-US"
      />
    </Card>
  ),
};
