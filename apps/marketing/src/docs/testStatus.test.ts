import { describe, it, expect } from "vitest";
import {
  GATE_ORDER,
  overallStatus,
  type ComponentTestStatus,
  type GateKey,
  type GateStatus,
} from "./testStatus";

/** A component whose every gate is `base`, with `overrides` on top. */
function component(
  base: GateStatus,
  overrides: Partial<Record<GateKey, GateStatus>> = {},
): ComponentTestStatus {
  const gates = Object.fromEntries(
    GATE_ORDER.map((gate) => [gate, { status: overrides[gate] ?? base }]),
  );
  return { name: "Hero", category: "Blocks", ...gates } as ComponentTestStatus;
}

const REACT_ONLY = {
  frameworkA11y: "skip",
  frameworkVisual: "skip",
  frameworkInteraction: "skip",
} as const;

describe("overallStatus", () => {
  it("passes a React-only component whose every gate that applies passes", () => {
    expect(overallStatus(component("pass", REACT_ONLY))).toBe("pass");
  });

  it("still reports the worst gate that applies", () => {
    expect(overallStatus(component("pass", { ...REACT_ONLY, visual: "warn" }))).toBe("warn");
    expect(overallStatus(component("pass", { ...REACT_ONLY, a11y: "fail" }))).toBe("fail");
  });

  it("never passes a component a gate that applies has no results for", () => {
    // A narrowed run leaves a component it didn't test at "none". That must
    // never read as passing, however many gates don't apply.
    expect(overallStatus(component("pass", { ...REACT_ONLY, visual: "none" }))).toBe("none");
    expect(overallStatus(component("pass", { ...REACT_ONLY, interaction: "not-run" }))).toBe(
      "not-run",
    );
  });

  it("says skip only when no gate applies", () => {
    expect(overallStatus(component("skip"))).toBe("skip");
  });
});
