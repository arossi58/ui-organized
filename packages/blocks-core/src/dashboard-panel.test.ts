import { describe, expect, it } from "vitest";
import {
  DASHBOARD_PANEL_CHANGE_LABELS,
  DASHBOARD_PANEL_SKELETON_HEIGHT,
  blockDashboardPanelStyles,
  dashboardPanelBody,
  dashboardPanelChangeLabel,
  dashboardPanelRange,
  dashboardPanelStatKey,
} from "./dashboard-panel.js";

describe("DashboardPanel", () => {
  it("defaults to a ready panel with a padded body", () => {
    expect(blockDashboardPanelStyles()).toBe(
      "block-dashboard-panel block-dashboard-panel--ready block-dashboard-panel--padding-md",
    );
  });

  it("names every state and padding", () => {
    for (const state of ["ready", "loading", "empty", "error"] as const) {
      expect(blockDashboardPanelStyles({ state, padding: "none" })).toBe(
        `block-dashboard-panel block-dashboard-panel--${state} block-dashboard-panel--padding-none`,
      );
    }
  });

  it("draws a 15rem skeleton unless told otherwise", () => {
    expect(DASHBOARD_PANEL_SKELETON_HEIGHT).toBe("15rem");
  });

  it("reads a change in English unless given its own words", () => {
    expect(DASHBOARD_PANEL_CHANGE_LABELS).toEqual({ up: "Up", down: "Down", flat: "No change" });
    expect(dashboardPanelChangeLabel("up")).toBe("Up");
    expect(dashboardPanelChangeLabel("down", {})).toBe("Down");
    expect(dashboardPanelChangeLabel("flat", { up: "Hausse" })).toBe("No change");
    expect(dashboardPanelChangeLabel("up", { up: "Hausse" })).toBe("Hausse");
  });

  it("keys a stat by its label", () => {
    expect(dashboardPanelStatKey({ label: "Revenue" })).toBe("Revenue");
  });

  it("holds a range that is one of its options, and the first otherwise", () => {
    const options = [
      { value: "7d", label: "7 days" },
      { value: "30d", label: "30 days" },
    ];
    expect(dashboardPanelRange(options, "30d")).toBe("30d");
    expect(dashboardPanelRange(options, undefined)).toBe("7d");
    expect(dashboardPanelRange(options, null)).toBe("7d");
    expect(dashboardPanelRange(options, "1y")).toBe("7d");
    expect(dashboardPanelRange([], "7d")).toBeUndefined();
  });

  it("draws the children when ready, and the state's own slot otherwise", () => {
    expect(dashboardPanelBody(undefined)).toBe("children");
    expect(dashboardPanelBody("ready")).toBe("children");
    expect(dashboardPanelBody("loading")).toBe("loading");
    expect(dashboardPanelBody("empty")).toBe("empty");
    expect(dashboardPanelBody("error")).toBe("error");
  });
});
