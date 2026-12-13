import { describe, expect, it } from "vitest";
import type { BlockChangelogChangeData } from "./content.js";
import {
  CHANGELOG_CHANGE_LABELS,
  CHANGELOG_CHANGE_TYPES,
  CHANGELOG_CHANGE_VARIANTS,
  blockChangelogStyles,
  changelogReleaseId,
  groupChangelogChanges,
} from "./changelog.js";

describe("Changelog", () => {
  it("defaults to a rail with its heading at the start", () => {
    expect(blockChangelogStyles()).toBe(
      "block-changelog block-changelog--rail block-changelog--align-start",
    );
    expect(blockChangelogStyles({ variant: "list", align: "center" })).toBe(
      "block-changelog block-changelog--list block-changelog--align-center",
    );
  });

  it("names and colours every kind of change", () => {
    expect([...CHANGELOG_CHANGE_TYPES]).toEqual([
      "added",
      "changed",
      "fixed",
      "removed",
      "security",
    ]);
    expect(CHANGELOG_CHANGE_LABELS).toEqual({
      added: "Added",
      changed: "Changed",
      fixed: "Fixed",
      removed: "Removed",
      security: "Security",
    });
    expect(Object.keys(CHANGELOG_CHANGE_VARIANTS).sort()).toEqual(
      [...CHANGELOG_CHANGE_TYPES].sort(),
    );
  });

  it("keys a release by its id, or its version", () => {
    expect(changelogReleaseId({ version: "6.4.0" })).toBe("6.4.0");
    expect(changelogReleaseId({ id: "v6-4-0", version: "6.4.0" })).toBe("v6-4-0");
  });

  it("groups changes by kind in the vocabulary's order, each group in the caller's", () => {
    const changes: BlockChangelogChangeData[] = [
      { type: "fixed", text: "a" },
      { type: "added", text: "b" },
      { text: "c" },
      { type: "fixed", text: "d" },
      { type: "security", text: "e" },
      { type: "added", text: "f" },
    ];
    const groups = groupChangelogChanges(changes);
    expect(groups.map((g) => [g.type, g.changes.map((c) => c.text)])).toEqual([
      ["added", ["b", "f"]],
      ["fixed", ["a", "d"]],
      ["security", ["e"]],
      [undefined, ["c"]],
    ]);
    // The same objects, not copies, so an adapter's extra fields come through.
    expect(groups[0]!.changes[0]).toBe(changes[1]);
  });

  it("puts a kind outside the vocabulary with the unnamed, and makes no empty group", () => {
    const groups = groupChangelogChanges([
      { type: "deprecated" as never, text: "a" },
      { type: "removed", text: "b" },
    ]);
    expect(groups.map((g) => g.type)).toEqual(["removed", undefined]);
    expect(groupChangelogChanges([])).toEqual([]);
    expect(groupChangelogChanges(undefined)).toEqual([]);
  });
});
