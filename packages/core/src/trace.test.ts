import { describe, expect, it } from "vitest";
import { traceStepOpen } from "./trace.js";

describe("traceStepOpen", () => {
  it("opens while running, and closes once the step is done", () => {
    expect(traceStepOpen("pending", null)).toBe(false);
    expect(traceStepOpen("running", null)).toBe(true);
    expect(traceStepOpen("done", null)).toBe(false);
    expect(traceStepOpen("error", null)).toBe(false);
  });

  it("starts from defaultOpen when it isn't running", () => {
    expect(traceStepOpen("done", null, true)).toBe(true);
    expect(traceStepOpen("pending", undefined, true)).toBe(true);
  });

  it("keeps the reader's choice whatever the status does next", () => {
    expect(traceStepOpen("running", false)).toBe(false);
    expect(traceStepOpen("done", true)).toBe(true);
    expect(traceStepOpen("error", false, true)).toBe(false);
  });
});
