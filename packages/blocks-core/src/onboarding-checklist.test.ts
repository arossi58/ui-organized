import { describe, expect, it } from "vitest";
import {
  ONBOARDING_CHECKLIST_LABELS,
  blockOnboardingChecklistStyles,
  firstIncompleteTask,
  formatOnboardingProgress,
  onboardingComplete,
  onboardingOpenTask,
  onboardingProgress,
} from "./onboarding-checklist.js";

const tasks = [
  { id: "a", title: "A", completed: true },
  { id: "b", title: "B" },
  { id: "c", title: "C", completed: false },
];

describe("OnboardingChecklist", () => {
  it("names whether it is complete and collapsible", () => {
    expect(blockOnboardingChecklistStyles()).toBe(
      "block-onboarding-checklist block-onboarding-checklist--collapsible",
    );
    expect(blockOnboardingChecklistStyles({ complete: true, collapsible: false })).toBe(
      "block-onboarding-checklist block-onboarding-checklist--complete",
    );
    expect(blockOnboardingChecklistStyles({ complete: true, collapsible: true })).toBe(
      "block-onboarding-checklist block-onboarding-checklist--complete block-onboarding-checklist--collapsible",
    );
  });

  it("says each state in English unless told otherwise", () => {
    expect(ONBOARDING_CHECKLIST_LABELS).toEqual({
      completedLabel: "Completed",
      incompleteLabel: "Not completed",
      toggleLabel: "Show steps",
    });
  });

  it("counts the tasks done, and the share as a whole percentage", () => {
    expect(onboardingProgress(tasks)).toEqual({ completed: 1, total: 3, percent: 33 });
    expect(onboardingProgress([{ completed: true }, { completed: true }, {}])).toEqual({
      completed: 2,
      total: 3,
      percent: 67,
    });
    expect(onboardingProgress([])).toEqual({ completed: 0, total: 0, percent: 0 });
    expect(onboardingProgress([{ completed: true }])).toEqual({
      completed: 1,
      total: 1,
      percent: 100,
    });
  });

  it("writes the progress line from the caller's template", () => {
    const progress = { completed: 2, total: 5, percent: 40 };
    expect(formatOnboardingProgress("{completed} of {total} done", progress)).toBe("2 of 5 done");
    expect(
      formatOnboardingProgress("{percent}% ({completed}/{total}), {completed}", progress),
    ).toBe("40% (2/5), 2");
    expect(formatOnboardingProgress("Getting there", progress)).toBe("Getting there");
  });

  it("finds the first task not yet done", () => {
    expect(firstIncompleteTask(tasks)?.id).toBe("b");
    expect(firstIncompleteTask([{ id: "a", completed: true }])).toBeUndefined();
    expect(firstIncompleteTask([])).toBeUndefined();
  });

  it("is complete only with tasks, every one done", () => {
    expect(onboardingComplete(tasks)).toBe(false);
    expect(onboardingComplete([{ completed: true }, { completed: true }])).toBe(true);
    expect(onboardingComplete([])).toBe(false);
  });

  it("opens the first incomplete task, or the reader's choice while it still stands", () => {
    expect(onboardingOpenTask(tasks, undefined)).toBe("b");
    expect(onboardingOpenTask(tasks, null)).toBe("b");
    // They opened a, while b was the first incomplete.
    expect(onboardingOpenTask(tasks, { id: "a", anchor: "b" })).toBe("a");
    // They closed the open one.
    expect(onboardingOpenTask(tasks, { id: null, anchor: "b" })).toBeNull();
    // b got done since: the choice lapses, and c opens.
    const later = tasks.map((task) => (task.id === "b" ? { ...task, completed: true } : task));
    expect(onboardingOpenTask(later, { id: "a", anchor: "b" })).toBe("c");
    // A chosen task that is gone opens nothing.
    expect(onboardingOpenTask(tasks, { id: "zz", anchor: "b" })).toBeNull();
    // Every task done: nothing opens unless the reader opens one.
    const done = tasks.map((task) => ({ ...task, completed: true }));
    expect(onboardingOpenTask(done, undefined)).toBeNull();
    expect(onboardingOpenTask(done, { id: "a", anchor: undefined })).toBe("a");
  });
});
