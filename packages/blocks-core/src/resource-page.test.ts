import { describe, expect, it } from "vitest";
import {
  RESOURCE_PAGE_LABELS,
  blockResourceBulkStyles,
  blockResourcePageStyles,
  resolveResourcePanel,
  resolveResourceView,
  resourceBulkActive,
  resourcePageBody,
  resourceSelectedLabel,
  resourceTableLabel,
  resourceViewTabId,
  resourceViewTabValue,
} from "./resource-page.js";

const VIEWS = [{ id: "all" }, { id: "un paid" }, { id: "returns" }];

describe("ResourcePage's recipes", () => {
  it("names the root for its state, ready by default", () => {
    expect(blockResourcePageStyles()).toBe("block-resource-page block-resource-page--ready");
    for (const state of ["ready", "loading", "empty", "error"] as const) {
      expect(blockResourcePageStyles({ state })).toBe(
        `block-resource-page block-resource-page--${state}`,
      );
    }
  });

  it("draws the bulk bar only when it is active", () => {
    expect(blockResourceBulkStyles()).toBe("block-resource-page__bulk");
    expect(blockResourceBulkStyles({ active: false })).toBe("block-resource-page__bulk");
    expect(blockResourceBulkStyles({ active: true })).toBe(
      "block-resource-page__bulk block-resource-page__bulk--active",
    );
  });
});

describe("the selection", () => {
  it("has default words that read right for any number", () => {
    expect(RESOURCE_PAGE_LABELS).toEqual({
      views: "Views",
      search: "Search",
      selected: "Selected: {count}",
    });
    expect(resourceSelectedLabel(RESOURCE_PAGE_LABELS.selected, 1)).toBe("Selected: 1");
    expect(resourceSelectedLabel(RESOURCE_PAGE_LABELS.selected, 12)).toBe("Selected: 12");
  });

  it("replaces every {count}, and leaves a template without one alone", () => {
    expect(resourceSelectedLabel("{count} of {count}", 3)).toBe("3 of 3");
    expect(resourceSelectedLabel("Some selected", 3)).toBe("Some selected");
  });

  it("is active only for a count over 0", () => {
    expect(resourceBulkActive(1)).toBe(true);
    expect(resourceBulkActive(40)).toBe(true);
    for (const count of [0, -1, undefined, null, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(resourceBulkActive(count), String(count)).toBe(false);
    }
  });
});

describe("the views", () => {
  it("chooses the view with the id, or the first", () => {
    expect(resolveResourceView(VIEWS, "returns")).toBe("returns");
    expect(resolveResourceView(VIEWS, "gone")).toBe("all");
    expect(resolveResourceView(VIEWS, undefined)).toBe("all");
    expect(resolveResourceView(VIEWS, null)).toBe("all");
  });

  it("chooses nothing without views", () => {
    expect(resolveResourceView(undefined, "all")).toBeNull();
    expect(resolveResourceView([], "all")).toBeNull();
  });

  it("stands a view's position in for its id as the tab's value, and back", () => {
    expect(VIEWS.map((view) => resourceViewTabValue(VIEWS, view.id))).toEqual(["0", "1", "2"]);
    expect(resourceViewTabValue(VIEWS, "gone")).toBe("0");
    expect(resourceViewTabValue(VIEWS, null)).toBe("0");
    expect(resourceViewTabId(VIEWS, "1")).toBe("un paid");
    expect(resourceViewTabId(VIEWS, 2)).toBe("returns");
    expect(resourceViewTabId(VIEWS, "7")).toBeNull();
    expect(resourceViewTabId(VIEWS, "all")).toBeNull();
  });
});

describe("the table region", () => {
  it("draws a state's slot only when the block has one", () => {
    const all = { loading: true, empty: true, error: true };
    expect(resourcePageBody("ready", all)).toBe("table");
    expect(resourcePageBody(undefined, all)).toBe("table");
    expect(resourcePageBody("loading", all)).toBe("loading");
    expect(resourcePageBody("empty", all)).toBe("empty");
    expect(resourcePageBody("error", all)).toBe("error");
    for (const state of ["loading", "empty", "error"] as const) {
      expect(resourcePageBody(state, {}), state).toBe("table");
    }
    expect(resourcePageBody("empty", { loading: true, error: true })).toBe("table");
  });

  it("is named by tableLabel, then titleText, then a string title", () => {
    expect(resourceTableLabel("All orders", "Orders", "Orders page")).toBe("All orders");
    expect(resourceTableLabel(undefined, "Orders", { node: true })).toBe("Orders");
    expect(resourceTableLabel(undefined, undefined, "Orders")).toBe("Orders");
    expect(resourceTableLabel(null, null, { node: true })).toBeUndefined();
  });
});

describe("the panels", () => {
  it("opens a panel only when the block has what it shows", () => {
    const both = { edit: true, remove: true };
    expect(resolveResourcePanel("edit", both)).toBe("edit");
    expect(resolveResourcePanel("delete", both)).toBe("delete");
    expect(resolveResourcePanel("none", both)).toBe("none");
    expect(resolveResourcePanel(undefined, both)).toBe("none");
    expect(resolveResourcePanel(null, both)).toBe("none");
    expect(resolveResourcePanel("edit", { remove: true })).toBe("none");
    expect(resolveResourcePanel("delete", { edit: true })).toBe("none");
  });
});
