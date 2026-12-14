/**
 * The release history the Foundations → Changelog page renders.
 *
 * Changesets already records every change to the library, in each package's
 * `CHANGELOG.md`. Reading those files directly is the whole point: a hand-kept
 * list on the site would drift from what was actually published the first time
 * someone released without updating it — the same argument `ThemingPage` makes
 * for importing `token-contract.json` rather than listing tokens by hand.
 *
 * What Changesets emits is close to readable but not quite: entries carry a bare
 * commit hash, dependency bumps sit in the prose as bullets, and there are no
 * dates. This module turns the markdown into a shape the page can lay out —
 * releases, grouped entries, dependency bumps pulled aside, dates joined in from
 * `manifest/release-dates.json` (see `scripts/sync-release-dates.mjs`).
 */
import reactMarkdown from "../../../../packages/react/CHANGELOG.md?raw";
import tokensMarkdown from "../../../../packages/tokens/CHANGELOG.md?raw";
import releaseDates from "../../../../manifest/release-dates.json";

// Everything else, globbed rather than imported: a package has no CHANGELOG.md
// until `changeset version` writes its first release (charts and blocks had none
// before 6.3.0, nor the Svelte, Vue and Angular blocks before their first
// release), and a static import of a missing file fails the build. A library tab
// appears once its file exists; an add-on joins its tab the same way.
const globbedMarkdown = import.meta.glob<string>(
  [
    "../../../../packages/svelte/CHANGELOG.md",
    "../../../../packages/vue/CHANGELOG.md",
    "../../../../packages/angular/CHANGELOG.md",
    "../../../../packages/react-table/CHANGELOG.md",
    "../../../../packages/svelte-table/CHANGELOG.md",
    "../../../../packages/vue-table/CHANGELOG.md",
    "../../../../packages/angular-table/CHANGELOG.md",
    "../../../../packages/react-charts/CHANGELOG.md",
    "../../../../packages/svelte-charts/CHANGELOG.md",
    "../../../../packages/vue-charts/CHANGELOG.md",
    "../../../../packages/angular-charts/CHANGELOG.md",
    "../../../../packages/react-blocks/CHANGELOG.md",
    "../../../../packages/svelte-blocks/CHANGELOG.md",
    "../../../../packages/vue-blocks/CHANGELOG.md",
    "../../../../packages/angular-blocks/CHANGELOG.md",
    "../../../../packages/core/CHANGELOG.md",
    "../../../../packages/table-core/CHANGELOG.md",
    "../../../../packages/charts-core/CHANGELOG.md",
    "../../../../packages/blocks-core/CHANGELOG.md",
  ],
  { query: "?raw", import: "default", eager: true },
);

function markdownOf(dir: string): string | undefined {
  return dir === "react"
    ? reactMarkdown
    : globbedMarkdown[`../../../../packages/${dir}/CHANGELOG.md`];
}

/**
 * What each library's tab is made of, by package directory: the library, its
 * add-ons, then the framework-free cores they render. All of them version in
 * lockstep, so a release of the library is a release of every one, and a reader
 * finds everything that changed in what they install under one version. Every
 * library has its blocks now (React's with all of them, the others as they are
 * ported), so `blocks-core` joins every tab.
 */
const LIBRARY_TABS = [
  {
    library: "react",
    addOns: ["react-table", "react-charts", "react-blocks"],
    cores: ["core", "table-core", "charts-core", "blocks-core"],
  },
  {
    library: "svelte",
    addOns: ["svelte-table", "svelte-charts", "svelte-blocks"],
    cores: ["core", "table-core", "charts-core", "blocks-core"],
  },
  {
    library: "vue",
    addOns: ["vue-table", "vue-charts", "vue-blocks"],
    cores: ["core", "table-core", "charts-core", "blocks-core"],
  },
  {
    library: "angular",
    addOns: ["angular-table", "angular-charts", "angular-blocks"],
    cores: ["core", "table-core", "charts-core", "blocks-core"],
  },
] as const;

export type BumpLevel = "major" | "minor" | "patch";

export interface ChangelogEntry {
  /**
   * The changeset's commit hash. Parsed so it can't leak into the body, but not
   * rendered — it's a Changesets artifact, not something a reader needs.
   */
  hash?: string;
  /** Entry markdown, dedented: summary line plus any continuation blocks. */
  body: string;
}

export interface ChangelogGroup {
  level: BumpLevel;
  entries: ChangelogEntry[];
}

export interface ChangelogRelease {
  version: string;
  /** Anchor id, namespaced by package — two packages both have a `3.0.0`. */
  id: string;
  bump: BumpLevel;
  /** ISO date from the git tag. Absent when the version was never tagged. */
  date?: string;
  groups: ChangelogGroup[];
  /** `@scope/pkg@version` strings from the `Updated dependencies` bullets. */
  dependencies: string[];
}

export interface PackageChangelog {
  /** Full package name, e.g. `@ui-organized/react`. */
  name: string;
  /** Last path segment, used for anchors and the tab label: `react`. */
  slug: string;
  releases: ChangelogRelease[];
}

const HEADING_1 = /^# (.+?)\s*$/;
const HEADING_2 = /^## (.+?)\s*$/;
const HEADING_3 = /^### (Major|Minor|Patch) Changes\s*$/;
/** `- a013962: summary`. The hash is optional — older entries have none. */
const ENTRY_HASH = /^([0-9a-f]{7,40}): /;
/** A bullet in an `Updated dependencies` body: `- @ui-organized/schema@3.1.0`. */
const DEPENDENCY = /^-\s+(\S+@\d[^\s]*)\s*$/;
/** An entry that is nothing but a package and version: `@ui-organized/core@6.1.0`. */
const BARE_DEPENDENCY = /^(\S+@\d[^\s]*)$/;

/**
 * Continuation lines are indented two spaces by Changesets; stripping exactly
 * that turns an entry's sub-bullets and fenced blocks back into ordinary
 * top-level markdown. Blank lines have no indent to strip.
 */
function dedent(lines: string[]): string {
  return lines
    .map((line) => (line.startsWith("  ") ? line.slice(2) : line))
    .join("\n")
    .replace(/\s+$/, "");
}

function slugifyVersion(version: string): string {
  return version.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/**
 * Which part of the version moved, by comparing against the next-older release.
 * Exact, and cheaper than trusting the `### … Changes` headings — a release can
 * carry a `Patch Changes` block of dependency bumps while itself being a minor.
 */
function bumpBetween(
  version: string,
  previous: string | undefined,
  groups: ChangelogGroup[],
): BumpLevel {
  if (previous) {
    const now = version.split(".").map(Number);
    const before = previous.split(".").map(Number);
    if (now[0] !== before[0]) return "major";
    if (now[1] !== before[1]) return "minor";
    return "patch";
  }
  // The oldest release in the file has nothing to compare against.
  if (groups.some((group) => group.level === "major")) return "major";
  if (groups.some((group) => group.level === "minor")) return "minor";
  return "patch";
}

export function parseChangelog(
  markdown: string,
  dates: Record<string, string> = {},
): PackageChangelog {
  let name = "";
  const releases: ChangelogRelease[] = [];

  let release: ChangelogRelease | null = null;
  let group: ChangelogGroup | null = null;
  let entry: string[] | null = null;

  const closeEntry = () => {
    if (!entry || !release) {
      entry = null;
      return;
    }

    const body = dedent(entry);
    entry = null;
    if (!body) return;

    // Dependency bumps are noise in the prose: several `Updated dependencies`
    // bullets in a row, then one indented list of the packages they moved. The
    // hashes in `Updated dependencies [abc1234]` don't pair up 1:1 with that
    // list, so they're dropped and only the packages are kept.
    if (body.startsWith("Updated dependencies")) {
      for (const line of body.split("\n")) {
        const match = DEPENDENCY.exec(line.trim());
        if (match) release.dependencies.push(match[1]);
      }
      return;
    }

    const hashed = ENTRY_HASH.exec(body);
    const text = hashed ? body.slice(hashed[0].length) : body;

    // A dependency bump with no changeset of its own (a lockstep sibling moving)
    // comes out without its `Updated dependencies` line: as a bullet of its own
    // (`- @ui-organized/core@6.1.0`), or nested under the entry before it. Both
    // are dependencies, not prose.
    const bare = BARE_DEPENDENCY.exec(text);
    if (bare) {
      release.dependencies.push(bare[1]);
      return;
    }
    const lines = text.split("\n");
    const trailing: string[] = [];
    while (lines.length > 1) {
      const match = DEPENDENCY.exec(lines[lines.length - 1].trim());
      if (!match) break;
      trailing.unshift(match[1]);
      lines.pop();
    }
    release.dependencies.push(...trailing);

    (group?.entries ?? []).push({ hash: hashed?.[1], body: lines.join("\n").replace(/\s+$/, "") });
  };

  for (const line of markdown.split("\n")) {
    // Everything structural sits at column 0, and every continuation line is
    // indented — so an unindented line always ends the entry being collected.
    const structural = !line.startsWith(" ") && line.trim() !== "";

    if (structural) {
      const heading3 = HEADING_3.exec(line);
      if (heading3) {
        closeEntry();
        group = { level: heading3[1].toLowerCase() as BumpLevel, entries: [] };
        release?.groups.push(group);
        continue;
      }

      const heading2 = HEADING_2.exec(line);
      if (heading2) {
        closeEntry();
        group = null;
        release = {
          version: heading2[1],
          id: "",
          bump: "patch",
          date: dates[heading2[1]],
          groups: [],
          dependencies: [],
        };
        releases.push(release);
        continue;
      }

      const heading1 = HEADING_1.exec(line);
      if (heading1) {
        closeEntry();
        name = heading1[1];
        continue;
      }

      if (line.startsWith("- ")) {
        closeEntry();
        entry = [line.slice(2)];
        continue;
      }
    }

    // Not structural: either part of the entry being collected, or filler
    // between blocks that no entry is open to claim.
    if (entry) entry.push(line);
  }

  closeEntry();

  const slug = name.split("/").pop() ?? name;
  for (const [index, item] of releases.entries()) {
    item.id = `${slug}-${slugifyVersion(item.version)}`;
    item.bump = bumpBetween(item.version, releases[index + 1]?.version, item.groups);
    // A release whose only content was dependency bumps has empty groups left
    // behind; dropping them keeps the card from rendering a bare heading.
    item.groups = item.groups.filter((entryGroup) => entryGroup.entries.length > 0);
  }

  return { name, slug, releases };
}

const LEVELS: BumpLevel[] = ["major", "minor", "patch"];

/**
 * A changeset reads the same in every package it names, so its text is what
 * identifies it. Not its hash: that is the commit that added the changeset, and
 * one commit often adds several (`nav-menu-button-links` and `table-wheel-scroll`
 * share theirs), so keying on it dropped all but the first.
 */
const keyOf = (entry: ChangelogEntry) => entry.body;

/** The name of a `@scope/pkg@1.2.3` dependency, without its version. */
const dependencyName = (dependency: string) => dependency.slice(0, dependency.lastIndexOf("@"));

/**
 * One library's tab: its own releases, with the same versions of its add-ons and
 * of the cores folded into each.
 *
 * A changeset that names several of these packages appears in each of their
 * changelogs, so entries are kept once, first seen wins, the library's own first.
 * A core's entry joins only when no framework package carries it: an entry that
 * names React's or Svelte's package but not this library's is a change this
 * library didn't get (Carousel's fix in 6.3.0 names core, React, Svelte and Vue,
 * not Angular), while one that names a core alone is CSS every library renders.
 *
 * Only the library's own versions are listed. Dependencies on the folded packages
 * are dropped, since their changes are now on the card itself.
 */
export function foldChangelogs(
  library: PackageChangelog,
  addOns: PackageChangelog[],
  cores: PackageChangelog[],
  /** The other libraries' packages and add-ons, which decide whose a core entry is. */
  elsewhere: PackageChangelog[],
): PackageChangelog {
  const folded = new Set([library, ...addOns, ...cores].map((pkg) => pkg.name));
  const releaseOf = (pkg: PackageChangelog, version: string) =>
    pkg.releases.find((release) => release.version === version);

  const releases = library.releases.map((own): ChangelogRelease => {
    const othersCarry = new Set(
      elsewhere.flatMap(
        (pkg) =>
          releaseOf(pkg, own.version)?.groups.flatMap((group) => group.entries.map(keyOf)) ?? [],
      ),
    );
    const seen = new Set<string>();
    const byLevel = new Map<BumpLevel, ChangelogEntry[]>(LEVELS.map((level) => [level, []]));
    const dependencies: string[] = [];

    const take = (pkg: PackageChangelog, isCore: boolean) => {
      const release = pkg === library ? own : releaseOf(pkg, own.version);
      if (!release) return;
      for (const group of release.groups) {
        for (const entry of group.entries) {
          const key = keyOf(entry);
          if (seen.has(key) || (isCore && othersCarry.has(key))) continue;
          seen.add(key);
          byLevel.get(group.level)?.push(entry);
        }
      }
      for (const dependency of release.dependencies) {
        if (!folded.has(dependencyName(dependency)) && !dependencies.includes(dependency)) {
          dependencies.push(dependency);
        }
      }
    };
    take(library, false);
    for (const pkg of addOns) take(pkg, false);
    for (const pkg of cores) take(pkg, true);

    return {
      ...own,
      groups: LEVELS.flatMap((level) => {
        const entries = byLevel.get(level) ?? [];
        return entries.length > 0 ? [{ level, entries }] : [];
      }),
      dependencies,
    };
  });

  return { ...library, releases };
}

const dates = releaseDates as Record<string, Record<string, string>>;

const parsed = new Map<string, PackageChangelog | undefined>();

/**
 * A package's parsed changelog by directory, or nothing before its first release.
 * Parsed once: every tab reads the cores, and the other libraries' packages.
 */
function changelogOf(dir: string): PackageChangelog | undefined {
  if (!parsed.has(dir)) {
    const markdown = markdownOf(dir);
    parsed.set(
      dir,
      markdown === undefined
        ? undefined
        : parseChangelog(markdown, dates[`@ui-organized/${dir}`] ?? {}),
    );
  }
  return parsed.get(dir);
}

let cache: PackageChangelog[] | null = null;

/**
 * The packages the page documents, in tab order: the four component libraries,
 * each with its add-ons and the cores folded in (`LIBRARY_TABS`), then the
 * tokens that theme them.
 */
export function getChangelogs(): PackageChangelog[] {
  cache ??= [
    ...LIBRARY_TABS.flatMap((tab) => {
      const library = changelogOf(tab.library);
      if (!library) return [];
      const present = (dirs: readonly string[]) => dirs.flatMap((dir) => changelogOf(dir) ?? []);
      const elsewhere = present(
        LIBRARY_TABS.filter((other) => other !== tab).flatMap((other) => [
          other.library,
          ...other.addOns,
        ]),
      );
      return [foldChangelogs(library, present(tab.addOns), present(tab.cores), elsewhere)];
    }),
    parseChangelog(tokensMarkdown, dates["@ui-organized/tokens"] ?? {}),
  ];
  return cache;
}
