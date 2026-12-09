/**
 * The changelog parser, checked against the real `CHANGELOG.md` files.
 *
 * Live data on purpose, for the same reason `registry.test.ts` uses it: the
 * thing most likely to break this page is Changesets emitting a shape the
 * parser didn't expect, and a fixture would keep passing right through that.
 * The assertions are anchored to releases that have already shipped, so they
 * stay true as new ones land on top.
 */
import { describe, it, expect } from "vitest";
import reactMarkdown from "../../../../packages/react/CHANGELOG.md?raw";
import {
  foldChangelogs,
  getChangelogs,
  parseChangelog,
  type BumpLevel,
  type PackageChangelog,
} from "./changelog";

// By name, not position: the library tabs between these two appear as each
// package gets its first CHANGELOG.md.
function changelogOf(name: string): PackageChangelog {
  const found = getChangelogs().find((pkg) => pkg.name === name);
  if (!found) throw new Error(`no changelog for ${name}`);
  return found;
}
const react = changelogOf("@ui-organized/react");
const tokens = changelogOf("@ui-organized/tokens");

/** Every release in a package, keyed by version, for direct lookups. */
function byVersion(pkg: PackageChangelog) {
  return new Map(pkg.releases.map((release) => [release.version, release]));
}

describe("changelog parser", () => {
  it("reads the package name and slug from the H1", () => {
    expect(react.name).toBe("@ui-organized/react");
    expect(react.slug).toBe("react");
    expect(tokens.name).toBe("@ui-organized/tokens");
    expect(tokens.slug).toBe("tokens");
  });

  it("finds every release, newest first", () => {
    // A floor rather than an equality so publishing doesn't fail CI.
    expect(react.releases.length).toBeGreaterThanOrEqual(9);
    expect(react.releases.map((release) => release.version)).toContain("5.0.0");
    expect(react.releases[0].version).not.toBe(react.releases.at(-1)?.version);
  });

  it("namespaces anchor ids by package, so shared versions don't collide", () => {
    expect(byVersion(react).get("3.0.0")?.id).toBe("react-3-0-0");
    expect(byVersion(tokens).get("3.0.0")?.id).toBe("tokens-3-0-0");
  });

  it("derives the bump level from the version delta", () => {
    const releases = byVersion(react);
    expect(releases.get("5.0.1")?.bump).toBe("patch");
    expect(releases.get("5.0.0")?.bump).toBe("major");
    expect(releases.get("4.2.0")?.bump).toBe("minor");
    expect(releases.get("3.0.0")?.bump).toBe("major");
    expect(releases.get("2.1.0")?.bump).toBe("minor");
  });

  it("joins release dates from the generated manifest", () => {
    expect(byVersion(react).get("5.0.1")?.date).toBe("2026-07-27");
    expect(byVersion(tokens).get("3.3.0")?.date).toBe("2026-07-26");
  });

  it("strips the commit hash out of the entry body", () => {
    const entry = byVersion(react).get("5.0.1")?.groups[0].entries[0];
    expect(entry?.hash).toBe("a013962");
    expect(entry?.body.startsWith("Fix: icon registration")).toBe(true);
    expect(entry?.body).not.toContain("a013962:");
  });

  it("keeps entries that carry no hash at all", () => {
    // react 2.0.0's major entry predates hashed changesets.
    const entries =
      byVersion(react)
        .get("2.0.0")
        ?.groups.flatMap((group) => group.entries) ?? [];
    expect(entries).toHaveLength(1);
    expect(entries[0].hash).toBeUndefined();
    expect(entries[0].body).toContain("Base UI to Ark UI");
  });

  it("pulls dependency bumps aside instead of leaving them in the prose", () => {
    const release = byVersion(react).get("4.0.0");
    expect(release?.dependencies).toContain("@ui-organized/tokens@3.1.0");
    const bodies = release?.groups.flatMap((group) => group.entries.map((e) => e.body)) ?? [];
    expect(bodies.some((body) => body.includes("Updated dependencies"))).toBe(false);
  });

  it("drops groups left empty once their dependency bullets are removed", () => {
    for (const release of [...react.releases, ...tokens.releases]) {
      for (const group of release.groups) {
        expect(group.entries.length).toBeGreaterThan(0);
      }
    }
  });

  it("dedents continuation blocks so fenced code survives intact", () => {
    const body = byVersion(react).get("5.0.1")?.groups[0].entries[0].body ?? "";
    expect(body).toContain('```ts\nimport "@ui-organized/react/icons/lucide";');
    expect(body).toContain("```jsonc");
    // The closing fence must be at column 0 too, or the renderer never ends it.
    expect(body.split("\n").filter((line) => line === "```").length).toBeGreaterThan(0);
  });

  it("keeps a release's own sub-bullets as markdown", () => {
    const body = byVersion(tokens).get("3.3.0")?.groups[0].entries[0].body ?? "";
    expect(body).toContain("**`@ui-organized/react`**");
    expect(body).toContain("- `@ui-organized/react/styles.css` now resolves.");
  });

  it("leaves a version with no tag undated rather than guessing", () => {
    const parsed = parseChangelog(
      "# @scope/thing\n\n## 9.9.9\n\n### Patch Changes\n\n- nope\n",
      {},
    );
    expect(parsed.releases[0].date).toBeUndefined();
    expect(parsed.releases[0].bump).toBe("patch");
    expect(parsed.releases[0].groups[0].entries[0].body).toBe("nope");
  });

  // A lockstep sibling's bump with no changeset behind it is written without its
  // `Updated dependencies` line. react 6.1.0 is nothing else.
  it("reads a dependency bullet with no heading as a dependency, not an entry", () => {
    const own = parseChangelog(reactMarkdown);
    const release = own.releases.find((item) => item.version === "6.1.0");
    expect(release?.groups).toEqual([]);
    expect(release?.dependencies).toEqual(["@ui-organized/core@6.1.0"]);
  });

  it("pulls a dependency nested under an entry out of its body", () => {
    const parsed = parseChangelog(
      "# @scope/thing\n\n## 2.0.0\n\n### Patch Changes\n\n- Rows move.\n\n  - a sub-point\n  - @scope/core@2.0.0\n",
    );
    expect(parsed.releases[0].groups[0].entries[0].body).toBe("Rows move.\n\n- a sub-point");
    expect(parsed.releases[0].dependencies).toEqual(["@scope/core@2.0.0"]);
  });
});

/** A one-package changelog: `{ "2.0.0": { minor: ["abc1234: text"] } }`. */
function changelog(
  name: string,
  releases: Record<string, Partial<Record<BumpLevel, string[]>>>,
  deps: Record<string, string[]> = {},
) {
  const heading = { major: "Major", minor: "Minor", patch: "Patch" } as const;
  const body = Object.entries(releases)
    .map(([version, groups]) => {
      const blocks = Object.entries(groups).map(
        ([level, entries]) =>
          `### ${heading[level as BumpLevel]} Changes\n\n${(entries ?? []).map((entry) => `- ${entry}`).join("\n")}`,
      );
      const bumps = deps[version]?.map((dep) => `  - ${dep}`).join("\n");
      if (bumps) blocks.push(`### Patch Changes\n\n- Updated dependencies [abc1234]\n${bumps}`);
      return `## ${version}\n\n${blocks.join("\n\n")}`;
    })
    .join("\n\n");
  return parseChangelog(`# ${name}\n\n${body}\n`);
}

const bodiesOf = (pkg: PackageChangelog, version: string) =>
  pkg.releases
    .find((release) => release.version === version)
    ?.groups.flatMap((group) => group.entries.map((entry) => entry.body)) ?? [];

describe("folding add-ons and cores into a library's tab", () => {
  const library = changelog("@s/svelte", {
    "2.0.0": { minor: ["aaaaaaa: Svelte's own", "bbbbbbb: Every library's"] },
    "1.0.0": { major: ["ccccccc: First"] },
  });
  const addOn = changelog(
    "@s/svelte-table",
    {
      "2.0.0": { patch: ["ddddddd: Svelte's table", "bbbbbbb: Every library's"] },
      "1.5.0": { patch: ["eeeeeee: Never shipped in the library"] },
    },
    { "2.0.0": ["@s/svelte@2.0.0", "@s/utils@4.1.0"] },
  );
  const core = changelog("@s/core", {
    "2.0.0": {
      minor: ["bbbbbbb: Every library's"],
      patch: ["fffffff: CSS every library renders", "ggggggg: React's and Vue's, not Svelte's"],
    },
  });
  const elsewhere = [
    changelog("@s/react", {
      "2.0.0": { minor: ["ggggggg: React's and Vue's, not Svelte's", "bbbbbbb: Every library's"] },
    }),
  ];
  const tab = foldChangelogs(library, [addOn], [core], elsewhere);

  it("keeps the library's name, versions and anchors", () => {
    expect(tab.name).toBe("@s/svelte");
    expect(tab.releases.map((release) => release.version)).toEqual(["2.0.0", "1.0.0"]);
    expect(tab.releases[0].id).toBe("svelte-2-0-0");
  });

  it("lists a changeset once, however many of the packages name it", () => {
    expect(bodiesOf(tab, "2.0.0").filter((body) => body === "Every library's")).toHaveLength(1);
  });

  it("keeps two changesets that one commit added, though they share a hash", () => {
    const sameCommit = foldChangelogs(
      changelog("@s/svelte", { "2.0.0": { minor: ["1234567: One"] } }),
      [],
      [changelog("@s/core", { "2.0.0": { patch: ["1234567: Two"] } })],
      [changelog("@s/react", { "2.0.0": { minor: ["1234567: Three"] } })],
    );
    expect(bodiesOf(sameCommit, "2.0.0")).toEqual(["One", "Two"]);
  });

  it("adds the add-on's entries and a core's own, under their levels", () => {
    const release = tab.releases[0];
    expect(release.groups.map((group) => group.level)).toEqual(["minor", "patch"]);
    expect(release.groups[1].entries.map((entry) => entry.body)).toEqual([
      "Svelte's table",
      "CSS every library renders",
    ]);
  });

  it("leaves out a core entry that another library's package carries and this one's doesn't", () => {
    expect(bodiesOf(tab, "2.0.0")).not.toContain("React's and Vue's, not Svelte's");
  });

  it("lists only the library's own versions", () => {
    expect(tab.releases.map((release) => release.version)).not.toContain("1.5.0");
    const everyBody = tab.releases.flatMap((release) => bodiesOf(tab, release.version));
    expect(everyBody).not.toContain("Never shipped in the library");
  });

  it("drops dependencies on packages the tab folds in, and keeps the rest", () => {
    expect(tab.releases[0].dependencies).toEqual(["@s/utils@4.1.0"]);
  });
});

describe("the library tabs", () => {
  const svelte = changelogOf("@ui-organized/svelte");
  const angular = changelogOf("@ui-organized/angular");

  it("carries the table's fixes, which the libraries' own changelogs never had", () => {
    expect(
      bodiesOf(react, "6.1.0").some((body) =>
        body.startsWith("Body cells now move with their headers"),
      ),
    ).toBe(true);
    expect(
      bodiesOf(angular, "6.1.0").some((body) =>
        body.startsWith("`UioDataTable` now renders the row detail panel"),
      ),
    ).toBe(true);
  });

  it("never shows a bare dependency as a change", () => {
    for (const pkg of [react, svelte, angular]) {
      for (const release of pkg.releases) {
        for (const body of bodiesOf(pkg, release.version))
          expect(body).not.toMatch(/^@ui-organized\/\S+@\d/);
      }
    }
  });

  it("shows a change that every package named once per tab", () => {
    // 6.0.0's icon-names entry is in react, core and every table package.
    const icons = bodiesOf(react, "6.0.0").filter((body) =>
      body.startsWith("**Icons use your icon library's own names"),
    );
    expect(icons).toHaveLength(1);
  });

  it("lists no dependency on a package the tab already shows", () => {
    for (const release of react.releases) {
      expect(
        release.dependencies.some((dep) =>
          /^@ui-organized\/(core|table-core|react-table)@/.test(dep),
        ),
      ).toBe(false);
    }
  });
});
