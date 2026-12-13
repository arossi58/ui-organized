import { describe, expect, it } from "vitest";
import {
  blockWizardStyles,
  wizardCanGoTo,
  wizardIndex,
  wizardNext,
  wizardPrevious,
  wizardStepLabel,
  wizardStepState,
} from "./wizard.js";
import * as core from "./index.js";
import type { BlockWizardStepData } from "./forms.js";

const STEPS: BlockWizardStepData[] = [
  { id: "account", title: "Account" },
  { id: "profile", title: "Profile", description: "Who you are.", optional: true },
  { id: "review", title: "Review" },
];

describe("blockWizardStyles", () => {
  it("defaults to stacked and linear, with the heading at the start", () => {
    expect(blockWizardStyles()).toBe(
      "block-wizard block-wizard--stacked block-wizard--align-start block-wizard--linear",
    );
  });

  it("names every layout and alignment, and drops the linear class when free", () => {
    expect(blockWizardStyles({ layout: "sidebar", align: "center", linear: false })).toBe(
      "block-wizard block-wizard--sidebar block-wizard--align-center",
    );
  });

  it("is exported from the package with its helpers", () => {
    expect(core.blockWizardStyles).toBe(blockWizardStyles);
    expect(core.wizardIndex).toBe(wizardIndex);
    expect(core.wizardNext).toBe(wizardNext);
    expect(core.wizardPrevious).toBe(wizardPrevious);
    expect(core.wizardCanGoTo).toBe(wizardCanGoTo);
    expect(core.wizardStepState).toBe(wizardStepState);
    expect(core.wizardStepLabel).toBe(wizardStepLabel);
  });
});

describe("wizardIndex", () => {
  it("finds a step by its id", () => {
    expect(wizardIndex(STEPS, "account")).toBe(0);
    expect(wizardIndex(STEPS, "review")).toBe(2);
  });

  it("is the first step for null, unset, or an id the wizard doesn't have", () => {
    expect(wizardIndex(STEPS, null)).toBe(0);
    expect(wizardIndex(STEPS, undefined)).toBe(0);
    expect(wizardIndex(STEPS, "billing")).toBe(0);
  });

  it("is -1 with no steps", () => {
    expect(wizardIndex([], "account")).toBe(-1);
    expect(wizardIndex([], null)).toBe(-1);
  });
});

describe("wizardNext and wizardPrevious", () => {
  it("name the neighbours", () => {
    expect(wizardNext(STEPS, "account")).toBe("profile");
    expect(wizardNext(STEPS, "profile")).toBe("review");
    expect(wizardPrevious(STEPS, "review")).toBe("profile");
    expect(wizardPrevious(STEPS, "profile")).toBe("account");
  });

  it("are null at the ends", () => {
    expect(wizardNext(STEPS, "review")).toBeNull();
    expect(wizardPrevious(STEPS, "account")).toBeNull();
  });

  it("count an unknown id as the first step", () => {
    expect(wizardNext(STEPS, "billing")).toBe("profile");
    expect(wizardPrevious(STEPS, "billing")).toBeNull();
    expect(wizardNext(STEPS, null)).toBe("profile");
  });

  it("are null with no steps, or one", () => {
    expect(wizardNext([], "account")).toBeNull();
    expect(wizardPrevious([], "account")).toBeNull();
    expect(wizardNext([{ id: "only" }], "only")).toBeNull();
    expect(wizardPrevious([{ id: "only" }], "only")).toBeNull();
  });
});

describe("wizardCanGoTo", () => {
  it("goes back only when linear, which is the default", () => {
    expect(wizardCanGoTo(STEPS, "profile", "account")).toBe(true);
    expect(wizardCanGoTo(STEPS, "profile", "review")).toBe(false);
    expect(wizardCanGoTo(STEPS, "review", "account", true)).toBe(true);
    expect(wizardCanGoTo(STEPS, "account", "profile", true)).toBe(false);
  });

  it("goes anywhere when not linear", () => {
    expect(wizardCanGoTo(STEPS, "account", "review", false)).toBe(true);
    expect(wizardCanGoTo(STEPS, "review", "account", false)).toBe(true);
  });

  it("never goes to the current step, or to one the wizard doesn't have", () => {
    expect(wizardCanGoTo(STEPS, "profile", "profile", true)).toBe(false);
    expect(wizardCanGoTo(STEPS, "profile", "profile", false)).toBe(false);
    expect(wizardCanGoTo(STEPS, "profile", "billing", false)).toBe(false);
    expect(wizardCanGoTo([], null, "account", false)).toBe(false);
  });

  it("counts an unknown current step as the first", () => {
    expect(wizardCanGoTo(STEPS, "billing", "account", false)).toBe(false);
    expect(wizardCanGoTo(STEPS, "billing", "profile", true)).toBe(false);
    expect(wizardCanGoTo(STEPS, null, "profile", false)).toBe(true);
  });
});

describe("wizardStepState", () => {
  it("is complete behind the current step, current on it, and upcoming ahead", () => {
    expect(STEPS.map((step) => wizardStepState(STEPS, "profile", step.id))).toEqual([
      "complete",
      "current",
      "upcoming",
    ]);
    expect(STEPS.map((step) => wizardStepState(STEPS, "account", step.id))).toEqual([
      "current",
      "upcoming",
      "upcoming",
    ]);
    expect(STEPS.map((step) => wizardStepState(STEPS, "review", step.id))).toEqual([
      "complete",
      "complete",
      "current",
    ]);
  });

  it("is upcoming for a step the wizard doesn't have", () => {
    expect(wizardStepState(STEPS, "profile", "billing")).toBe("upcoming");
  });

  it("counts an unknown current step as the first", () => {
    expect(wizardStepState(STEPS, "billing", "account")).toBe("current");
    expect(wizardStepState(STEPS, undefined, "profile")).toBe("upcoming");
  });
});

describe("wizardStepLabel", () => {
  it("fills in the step's number and the total", () => {
    expect(wizardStepLabel("Step {current} of {total}", 2, 4)).toBe("Step 2 of 4");
  });

  it("fills in every placeholder, in any order, and leaves other text alone", () => {
    expect(wizardStepLabel("{total} steps, on {current} ({current}/{total})", 1, 3)).toBe(
      "3 steps, on 1 (1/3)",
    );
    expect(wizardStepLabel("Almost there", 3, 3)).toBe("Almost there");
  });
});
