import { describe, expect, it } from "vitest";
import {
  blockLocationsStyles,
  locationKey,
  locationsColumns,
  locationsGridded,
  resolveLocation,
} from "./locations.js";

describe("Locations", () => {
  it("defaults to a split with no map, its heading at the start", () => {
    expect(blockLocationsStyles()).toBe(
      "block-locations block-locations--split block-locations--map-end block-locations--align-start block-locations--no-map",
    );
  });

  it("names every layout, side and alignment", () => {
    expect(
      blockLocationsStyles({ layout: "stacked", mapPosition: "start", align: "center", map: true }),
    ).toBe(
      "block-locations block-locations--stacked block-locations--map-start block-locations--align-center block-locations--with-map",
    );
  });

  it("keys a place by its id, or its name", () => {
    expect(locationKey({ name: "Lisbon studio" })).toBe("Lisbon studio");
    expect(locationKey({ id: "lisbon", name: "Lisbon studio" })).toBe("lisbon");
  });

  it("lays the places out as a grid, except beside a map", () => {
    expect(locationsGridded("split", true)).toBe(false);
    expect(locationsGridded(undefined, true)).toBe(false);
    expect(locationsGridded("split", false)).toBe(true);
    expect(locationsGridded("stacked", true)).toBe(true);
    expect(locationsGridded("stacked", false)).toBe(true);
  });

  it("gives a grid three columns, or two when a third would strand a card", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(locationsColumns)).toEqual([2, 2, 2, 3, 2, 3, 3, 3]);
  });

  it("selects a place the list has, and nothing for an id it doesn't", () => {
    const places = [{ id: "lisbon", name: "Lisbon studio" }, { name: "Oslo office" }];
    expect(resolveLocation(places, "lisbon")).toBe("lisbon");
    expect(resolveLocation(places, "Oslo office")).toBe("Oslo office");
    expect(resolveLocation(places, "Lisbon studio")).toBeNull();
    expect(resolveLocation(places, "paris")).toBeNull();
    expect(resolveLocation(places, null)).toBeNull();
    expect(resolveLocation(places, undefined)).toBeNull();
  });
});
