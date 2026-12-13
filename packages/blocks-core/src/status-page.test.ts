import { describe, expect, it } from "vitest";
import {
  STATUS_PAGE_ICONS,
  blockStatusPageStyles,
  statusPageActionIntent,
  statusPageAlign,
  statusPageRole,
} from "./status-page.js";

describe("blockStatusPageStyles", () => {
  it("defaults to a centred page that wasn't found", () => {
    expect(blockStatusPageStyles()).toBe(
      "block-status-page block-status-page--centered block-status-page--not-found block-status-page--align-center",
    );
  });

  it("names every layout, status and alignment", () => {
    expect(blockStatusPageStyles({ layout: "split", status: "error", align: "start" })).toBe(
      "block-status-page block-status-page--split block-status-page--error block-status-page--align-start",
    );
    expect(blockStatusPageStyles({ status: "success" })).toContain("block-status-page--success");
    expect(blockStatusPageStyles({ status: "maintenance" })).toContain(
      "block-status-page--maintenance",
    );
  });
});

describe("STATUS_PAGE_ICONS", () => {
  it("gives every status a glyph and a colour", () => {
    expect(STATUS_PAGE_ICONS).toEqual({
      "not-found": { glyph: "search", color: "neutral" },
      error: { glyph: "alert-circle", color: "error" },
      success: { glyph: "check-circle", color: "success" },
      maintenance: { glyph: "settings", color: "caution" },
    });
  });
});

describe("statusPageRole", () => {
  it("interrupts for an error, waits for a success, and says nothing otherwise", () => {
    expect(statusPageRole("error")).toBe("alert");
    expect(statusPageRole("success")).toBe("status");
    expect(statusPageRole("not-found")).toBeUndefined();
    expect(statusPageRole("maintenance")).toBeUndefined();
  });
});

describe("statusPageAlign", () => {
  it("centres one column and starts a split at the edge, unless told", () => {
    expect(statusPageAlign("centered")).toBe("center");
    expect(statusPageAlign("split")).toBe("start");
    expect(statusPageAlign("centered", "start")).toBe("start");
    expect(statusPageAlign("split", "center")).toBe("center");
    expect(statusPageAlign("split", null)).toBe("start");
  });
});

describe("statusPageActionIntent", () => {
  it("makes the first action primary and the rest secondary, unless they say", () => {
    expect(statusPageActionIntent({}, 0)).toBe("primary");
    expect(statusPageActionIntent({}, 1)).toBe("secondary");
    expect(statusPageActionIntent({}, 2)).toBe("secondary");
    expect(statusPageActionIntent({ intent: "ghost" }, 0)).toBe("ghost");
  });
});
