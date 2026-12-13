import { describe, expect, it } from "vitest";
import * as core from "./index.js";
import type { BlockSettingsStatus } from "./app.js";
import {
  blockSettingsSectionStyles,
  settingsCanSave,
  settingsHasSave,
  settingsInCard,
  settingsResetDisabled,
  settingsSaveDisabled,
  settingsSaving,
  settingsStatusLines,
} from "./settings-section.js";

const STATUSES: BlockSettingsStatus[] = ["idle", "dirty", "saving", "saved", "error"];
const by = (fn: (status: BlockSettingsStatus) => boolean) =>
  Object.fromEntries(STATUSES.map((status) => [status, fn(status)]));

describe("blockSettingsSectionStyles", () => {
  it("defaults to a plain group with its heading at the side", () => {
    expect(blockSettingsSectionStyles()).toBe(
      "block-settings-section block-settings-section--default block-settings-section--side",
    );
  });

  it("names every variant and layout", () => {
    expect(blockSettingsSectionStyles({ variant: "card", layout: "stacked" })).toBe(
      "block-settings-section block-settings-section--card block-settings-section--stacked",
    );
    expect(blockSettingsSectionStyles({ variant: "danger" })).toBe(
      "block-settings-section block-settings-section--danger block-settings-section--side",
    );
  });

  it("is exported from the package with its helpers", () => {
    expect(core.blockSettingsSectionStyles).toBe(blockSettingsSectionStyles);
    expect(core.settingsStatusLines).toBe(settingsStatusLines);
    expect(core.settingsSaveDisabled).toBe(settingsSaveDisabled);
    expect(core.settingsResetDisabled).toBe(settingsResetDisabled);
    expect(core.settingsCanSave).toBe(settingsCanSave);
    expect(core.settingsHasSave).toBe(settingsHasSave);
    expect(core.settingsInCard).toBe(settingsInCard);
  });
});

describe("the card and the save footer", () => {
  it("draws card and danger in a Card", () => {
    expect(settingsInCard(undefined)).toBe(false);
    expect(settingsInCard("default")).toBe(false);
    expect(settingsInCard("card")).toBe(true);
    expect(settingsInCard("danger")).toBe(true);
  });

  it("has a save footer with a save label, and never in a danger section", () => {
    expect(settingsHasSave("default", true)).toBe(true);
    expect(settingsHasSave("card", true)).toBe(true);
    expect(settingsHasSave(undefined, true)).toBe(true);
    expect(settingsHasSave("card", false)).toBe(false);
    expect(settingsHasSave("danger", true)).toBe(false);
  });
});

describe("the buttons", () => {
  it("disables save only with nothing to save", () => {
    expect(by(settingsSaveDisabled)).toEqual({
      idle: true,
      dirty: false,
      saving: false,
      saved: false,
      error: false,
    });
    expect(settingsSaveDisabled(undefined)).toBe(true);
  });

  it("shows save busy only while saving", () => {
    expect(by(settingsSaving)).toEqual({
      idle: false,
      dirty: false,
      saving: true,
      saved: false,
      error: false,
    });
  });

  it("disables reset unless there is something to put back", () => {
    expect(by(settingsResetDisabled)).toEqual({
      idle: true,
      dirty: false,
      saving: true,
      saved: true,
      error: false,
    });
    expect(settingsResetDisabled(undefined)).toBe(true);
  });

  it("reports a save unless there is nothing to save or one is running", () => {
    expect(by(settingsCanSave)).toEqual({
      idle: false,
      dirty: true,
      saving: false,
      saved: true,
      error: true,
    });
    expect(settingsCanSave(undefined)).toBe(false);
  });
});

describe("settingsStatusLines", () => {
  const messages = { dirty: "Unsaved changes", saved: "Saved", error: "Couldn't save" };

  it("says dirty and saved politely, and an error at once", () => {
    expect(settingsStatusLines("idle", messages)).toEqual({ polite: "", assertive: "" });
    expect(settingsStatusLines("dirty", messages)).toEqual({
      polite: "Unsaved changes",
      assertive: "",
    });
    expect(settingsStatusLines("saving", messages)).toEqual({ polite: "", assertive: "" });
    expect(settingsStatusLines("saved", messages)).toEqual({ polite: "Saved", assertive: "" });
    expect(settingsStatusLines("error", messages)).toEqual({
      polite: "",
      assertive: "Couldn't save",
    });
  });

  it("has no words of its own", () => {
    for (const status of STATUSES) {
      expect(settingsStatusLines(status), status).toEqual({ polite: "", assertive: "" });
      expect(settingsStatusLines(status, null), status).toEqual({ polite: "", assertive: "" });
    }
    expect(settingsStatusLines("dirty", { saved: "Saved" })).toEqual({ polite: "", assertive: "" });
    expect(settingsStatusLines(undefined, messages)).toEqual({ polite: "", assertive: "" });
  });
});
