import { describe, expect, it } from "vitest";
import type { ModeGroup } from "@ui-organized/tokens/theme-document";
import { modeSpecs } from "../src/collections";
import {
  reconcileModes,
  selectionFromName,
  storedModes,
  type ExistingMode,
} from "../src/reconcileModes";

const COLOR: ModeGroup = {
  id: "theme",
  name: "Color",
  kind: "color",
  default: "light",
  modes: [
    { id: "light", name: "Light", scheme: "light", contrast: "standard" },
    { id: "dark", name: "Dark", scheme: "dark", contrast: "standard" },
  ],
};
const BRAND: ModeGroup = {
  id: "brand",
  name: "Brand",
  kind: "brand",
  default: "acme",
  modes: [
    { id: "acme", name: "Acme" },
    { id: "globex", name: "Globex", overrides: { brandFamily: "cerise" } },
  ],
};
const BOTH = [BRAND, COLOR];

const existing = (...names: string[]): ExistingMode[] =>
  names.map((name, i) => ({ modeId: `m${i + 1}`, name }));

describe("modeSpecs", () => {
  it("names a one-group combination by its mode, and several by all of them", () => {
    expect(modeSpecs([COLOR], ["theme"]).map((s) => s.name)).toEqual(["Light", "Dark"]);
    expect(modeSpecs(BOTH, ["brand", "theme"]).map((s) => s.name)).toEqual([
      "Acme · Light",
      "Acme · Dark",
      "Globex · Light",
      "Globex · Dark",
    ]);
    expect(modeSpecs(BOTH, []).map((s) => s.name)).toEqual(["Value"]);
  });

  it("puts the default combination first", () => {
    const groups = [
      { ...BRAND, default: "globex" },
      { ...COLOR, default: "dark" },
    ];
    expect(modeSpecs(groups, ["brand", "theme"])[0]!.name).toBe("Globex · Dark");
  });
});

describe("selectionFromName", () => {
  it("reads a combination's name, case aside", () => {
    expect(selectionFromName(BOTH, "Globex · Dark")).toEqual({ brand: "globex", theme: "dark" });
    expect(selectionFromName(BOTH, "acme · light")).toEqual({ brand: "acme", theme: "light" });
    expect(selectionFromName(BOTH, "Dark")).toEqual({ theme: "dark" });
  });

  it("skips a part no group has, and gives up when nothing matches", () => {
    expect(selectionFromName([COLOR], "Acme · Dark")).toEqual({ theme: "dark" });
    expect(selectionFromName(BOTH, "High contrast")).toBeUndefined();
  });

  it("gives up on a name two groups share", () => {
    const density: ModeGroup = {
      id: "density",
      name: "Density",
      kind: "density",
      default: "light",
      modes: [{ id: "light", name: "Light" }],
    };
    expect(selectionFromName([density, COLOR], "Light")).toBeUndefined();
  });
});

describe("reconcileModes", () => {
  it("keeps a Light/Dark collection's modes", () => {
    const { actions, extra } = reconcileModes(
      existing("Light", "Dark"),
      undefined,
      modeSpecs([COLOR], ["theme"]),
      [COLOR],
      ["theme"],
    );
    expect(actions.map((a) => [a.kind, a.spec.name, "modeId" in a ? a.modeId : null])).toEqual([
      ["keep", "Light", "m1"],
      ["keep", "Dark", "m2"],
    ]);
    expect(extra).toEqual([]);
  });

  it("renames Light and Dark into the default brand's combinations when Semantic gains a group", () => {
    const deps = ["brand", "theme"];
    const { actions } = reconcileModes(
      existing("Light", "Dark"),
      storedModes(
        ["theme"],
        [
          { key: "light", modeId: "m1" },
          { key: "dark", modeId: "m2" },
        ],
      ),
      modeSpecs(BOTH, deps),
      BOTH,
      deps,
    );
    expect(
      actions.map((a) =>
        a.kind === "add" ? ["add", a.spec.name] : [a.kind, a.spec.name, a.modeId],
      ),
    ).toEqual([
      ["rename", "Acme · Light", "m1"],
      ["rename", "Acme · Dark", "m2"],
      ["add", "Globex · Light"],
      ["add", "Globex · Dark"],
    ]);
  });

  it("carries the default brand's modes back when Semantic loses a group, and leaves the rest", () => {
    const { actions, extra } = reconcileModes(
      existing("Acme · Light", "Acme · Dark", "Globex · Light", "Globex · Dark"),
      undefined,
      modeSpecs(BOTH, ["theme"]),
      BOTH,
      ["theme"],
    );
    expect(
      actions.map((a) => (a.kind === "add" ? ["add"] : [a.kind, a.spec.name, a.modeId])),
    ).toEqual([
      ["rename", "Light", "m1"],
      ["rename", "Dark", "m2"],
    ]);
    expect(extra.map((m) => m.name)).toEqual(["Globex · Light", "Globex · Dark"]);
  });

  it("follows the record over a designer's rename", () => {
    const { actions } = reconcileModes(
      existing("Day", "Night"),
      storedModes(
        ["theme"],
        [
          { key: "light", modeId: "m1" },
          { key: "dark", modeId: "m2" },
        ],
      ),
      modeSpecs([COLOR], ["theme"]),
      [COLOR],
      ["theme"],
    );
    expect(actions.map((a) => [a.kind, a.spec.name, "from" in a ? a.from : null])).toEqual([
      ["rename", "Light", "Day"],
      ["rename", "Dark", "Night"],
    ]);
  });

  it("claims a new collection's placeholder mode and adds the rest", () => {
    const { actions } = reconcileModes(
      existing("Mode 1"),
      undefined,
      modeSpecs([COLOR], ["theme"]),
      [COLOR],
      ["theme"],
    );
    expect(actions.map((a) => [a.kind, a.spec.name])).toEqual([
      ["rename", "Light"],
      ["add", "Dark"],
    ]);
  });

  it("leaves a mode it can't place, and reports it", () => {
    const { actions, extra } = reconcileModes(
      existing("Light", "Dark", "High contrast"),
      undefined,
      modeSpecs([COLOR], ["theme"]),
      [COLOR],
      ["theme"],
    );
    expect(actions.every((a) => a.kind === "keep")).toBe(true);
    expect(extra).toEqual([{ modeId: "m3", name: "High contrast" }]);
  });
});
