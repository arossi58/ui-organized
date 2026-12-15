import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import {
  combinationCount,
  combinations,
  comboName,
  missingPerCombination,
  type ThemeModel,
} from "@ui-organized/tokens/theme-document";
import { declaredTokens, namedFontFamilies, type Bundle, type BundleFont, type IconSettings } from "./bundle.js";
import {
  display,
  findTokenContract,
  FRAMEWORKS,
  LABELS,
  LIBRARIES,
  workspaceLibraries,
  type Framework,
  type Project,
} from "./project.js";
import { SETUP, type IconLibrary } from "./setup.js";

/**
 * The checks are the reason this command exists.
 *
 * Copying four files is `unzip && cp`; it does not need a package. What needs a
 * package is *validating at the moment of application*, which only the design
 * system can do because it is the only thing that knows its own contract. Every
 * failure below was silent at apply time in the investigation that prompted
 * this: the build stayed green and the app looked plausible while rendering the
 * wrong thing.
 */

/**
 * `pass` is a check that ran and found nothing wrong, and is the only finding
 * that wears a tick. `info` is context: a check that couldn't run for a reason
 * that isn't the theme's fault. They used to share the tick, so "coverage not
 * checked" read as a pass — the same lesson `scripts/smoke.mjs` records.
 */
export type Severity = "error" | "warning" | "info" | "pass";

export interface Finding {
  severity: Severity;
  title: string;
  /** What it means and what to do, in prose. */
  detail: string;
}

// ─── 0. Which library ────────────────────────────────────────────────────────

export interface Target {
  /** The library the advice is for. React when nothing says otherwise, as before. */
  framework: Framework;
  findings: Finding[];
}

/**
 * Which library the printed steps and `icons.ts` are for: `--framework`, else
 * the one package.json lists.
 *
 * Never fatal. The files a theme writes are the same for every library, so not
 * knowing only changes the advice, and that is said out loud rather than
 * guessed silently. A monorepo root gets the one piece of advice that helps:
 * which `--cwd` to run in, since applying at the root lands the theme beside
 * no app.
 */
export function targetFramework(project: Project, requested?: Framework): Target {
  if (requested) {
    // Trusted, but not silently: steps for a library the app doesn't install
    // are steps that can't work.
    if (project.libraries.length === 0 || project.libraries.includes(requested)) {
      return { framework: requested, findings: [] };
    }
    return {
      framework: requested,
      findings: [
        {
          severity: "warning",
          title: `--framework ${requested}, but this project installs ${project.libraries.map((fw) => LIBRARIES[fw]).join(" and ")}`,
          detail:
            `The steps below are for ${LABELS[requested]}, as asked, and ${LIBRARIES[requested]} isn't in package.json. ` +
            `Drop --framework to use ${LABELS[project.libraries[0]!]}'s.`,
        },
      ],
    };
  }
  const [first, ...others] = project.libraries;
  if (first) {
    if (others.length === 0) return { framework: first, findings: [] };
    return {
      framework: first,
      findings: [
        {
          severity: "warning",
          title: `This project installs ${project.libraries.map((fw) => LIBRARIES[fw]).join(" and ")}`,
          detail: `The steps below are for ${LABELS[first]}. Pass --framework ${project.libraries.join("|")} to choose.`,
        },
      ],
    };
  }

  const workspaces = workspaceLibraries(project.root);
  if (workspaces.length > 0) {
    const where = workspaces.map((pkg) => `${pkg.dir} (${pkg.libraries.map((fw) => LIBRARIES[fw]).join(", ")})`);
    return {
      framework: workspaces[0]!.libraries[0]!,
      findings: [
        {
          severity: "warning",
          title: "This is a workspace root, and the library is in a workspace package",
          detail:
            `Declared in ${where.join(", ")}. Applied here, the theme lands in this root's src/, beside no app. ` +
            `Re-run with --cwd ${workspaces[0]!.dir} to apply it to that app and check it against its library.`,
        },
      ],
    };
  }

  return {
    framework: "react",
    findings: [
      {
        severity: "warning",
        title: "Couldn't tell which UI Organized library this project uses",
        detail:
          `package.json lists none of ${FRAMEWORKS.map((fw) => LIBRARIES[fw]).join(", ")}, so the steps below are React's. ` +
          "Pass --framework svelte, vue or angular for another library's.",
      },
    ],
  };
}

/**
 * An icon set the library has no adapter for.
 *
 * Svelte ships lucide and tabler only, and the Theme Builder offers Heroicons
 * whichever library you use. Printing `@ui-organized/svelte/icons/heroicons`
 * would send someone to a subpath that doesn't exist.
 */
export function checkIconAdapter(framework: Framework, icons: IconSettings | undefined): Finding[] {
  if (!icons || SETUP[framework].iconPackages[icons.library as IconLibrary]) return [];
  const sets = Object.keys(SETUP[framework].iconPackages);
  return [
    {
      severity: "warning",
      title: `${LIBRARIES[framework]} has no ${icons.library} adapter`,
      detail:
        `The theme picks ${icons.library}, but ${LIBRARIES[framework]}'s icon sets are ${sets.join(" and ")}. ` +
        "Pick one of those in the Theme Builder and re-export.",
    },
  ];
}

// ─── 1. Token coverage ───────────────────────────────────────────────────────

/**
 * Does the theme define everything the components read?
 *
 * `token-contract.json` ships with `@ui-organized/core`, which all four
 * libraries depend on, and is generated from the component CSS, so it is the
 * authoritative answer and cannot drift from the installed version. A theme
 * that misses an entry renders subtly wrong with nothing thrown — the original
 * report had a sidebar silently collapse and every portalled overlay lose its
 * stacking order.
 */
export function checkTokenCoverage(
  bundle: Bundle,
  project: Project,
  framework: Framework = "react",
  model?: ThemeModel,
): Finding[] {
  const contract = readContract(project, framework);
  if (!contract) {
    return [
      {
        severity: "warning",
        title: "Token coverage not checked",
        detail:
          `${LIBRARIES[framework]} isn't installed here, so there's no token contract to check the theme against. ` +
          "Install it and re-run to verify the theme is complete.",
      },
    ];
  }

  if (model) return coveragePerCombination(model, contract.tokens, componentsOf(framework));

  const declared = declaredTokens(bundle.files.get("theme.css")!);
  const missing = contract.tokens.filter((token) => !declared.has(token));
  if (missing.length === 0) {
    return [
      {
        severity: "pass",
        title: `Theme covers all ${contract.tokens.length} tokens ${componentsOf(framework)} read`,
        detail: "",
      },
    ];
  }
  return [missingFinding(missing)];
}

/**
 * Whose tokens the coverage line counts. Core's contract is the component
 * stylesheets', and the chart colours aren't in it, so "every token the
 * library reads" claimed more than was checked. `checkChartTokens` covers those.
 */
function componentsOf(framework: Framework): string {
  return `${LIBRARIES[framework]}'s components`;
}

// ─── 1a. Chart colours ───────────────────────────────────────────────────────

/**
 * The chart colours a current Theme Builder export declares, by group.
 *
 * Written out, as `INVERSE_TONE` is: charts-core's contract would only be on
 * disk after an install, and `create --no-install` applies a theme before one.
 * A test holds this list to `semanticColorMap.ts`, which the export reads.
 */
export const CHART_TOKEN_GROUPS: ReadonlyArray<{ name: string; tokens: readonly string[] }> = [
  {
    name: "series colours (--color-chart-1…14)",
    tokens: [
      ...Array.from({ length: 14 }, (_, i) => `--color-chart-${i + 1}`),
      "--color-chart-other",
      "--color-chart-grid",
      "--color-chart-axis",
    ],
  },
  {
    name: "brand palette (--color-chart-brand-*)",
    tokens: [
      "--color-chart-brand",
      ...Array.from({ length: 4 }, (_, i) => `--color-chart-brand-${i + 1}`),
      ...Array.from({ length: 7 }, (_, i) => `--color-chart-brand-seq-${i + 1}`),
    ],
  },
  {
    name: "sequential scale (--color-chart-seq-*)",
    tokens: Array.from({ length: 7 }, (_, i) => `--color-chart-seq-${i + 1}`),
  },
  {
    name: "diverging scale (--color-chart-div-*)",
    tokens: Array.from({ length: 9 }, (_, i) => `--color-chart-div-${i + 1}`),
  },
];

const CHARTS_PACKAGE = /^@ui-organized\/(?:(?:react|svelte|vue|angular)-charts|charts-core)$/;

/**
 * A theme exported before 6.4 has no chart colours, so the charts keep the
 * default palette rather than following the brand. Nothing breaks, which is
 * why it went unnoticed: a warning, and only when the project has charts.
 */
export function checkChartTokens(bundle: Bundle, project: Project): Finding[] {
  const charts = Object.keys(project.dependencies).find((name) => CHARTS_PACKAGE.test(name));
  if (!charts) return [];
  const declared = declaredTokens(bundle.files.get("theme.css")!);
  const all = CHART_TOKEN_GROUPS.flatMap((g) => g.tokens);
  const missing = CHART_TOKEN_GROUPS.filter((g) => g.tokens.some((t) => !declared.has(t)));
  if (missing.length === 0) {
    return [{ severity: "pass", title: `Theme covers all ${all.length} chart colours ${charts} reads`, detail: "" }];
  }
  return [
    {
      severity: "warning",
      title:
        missing.length === CHART_TOKEN_GROUPS.length
          ? "Theme has no chart colours"
          : `Theme is missing chart colours: ${listed(missing.map((g) => g.name.replace(/ \(.*/, "")))}`,
      detail:
        `Missing: ${missing.map((g) => g.name).join(", ")}.\n` +
        `This app uses ${charts}, so its charts will keep the default palette instead of following your brand. ` +
        "Themes exported before 6.4 have none, or only some, of them. " +
        "Re-export the theme from the 6.4 Theme Builder (or later) to add them.",
    },
  ];
}

const MISSING_ADVICE =
  "Components reference these, so they will fall back to whatever the cascade provides — " +
  "usually nothing. Re-export the theme from a current Theme Builder, or add them by hand.";

function missingFinding(missing: string[]): Finding {
  return {
    severity: "error",
    title: `Theme is missing ${missing.length} custom ${missing.length === 1 ? "property" : "properties"} the components read`,
    detail: `${missing.join(", ")}\n\n${MISSING_ADVICE}`,
  };
}

/**
 * Coverage for each combination of modes, read from theme.json.
 *
 * Checking theme.css as a whole passes a theme whose dark mode lacks a token
 * its light mode declares, and that token then renders in light on a dark
 * page. Only used when theme.css is exactly what theme.json describes.
 */
function coveragePerCombination(model: ThemeModel, tokens: string[], library: string): Finding[] {
  const count = combinationCount(model);
  const gaps = missingPerCombination(model, tokens);
  if (gaps.length === 0) {
    const ids = model.groups.map((g) => g.id);
    const names = combinations(model.groups).map((s) => comboName(model.groups, ids, s));
    const where =
      count === 1 ? "" : count === 2 ? ` in both ${names[0]} and ${names[1]}` : ` in all ${count} mode combinations`;
    return [{ severity: "pass", title: `Theme covers all ${tokens.length} tokens ${library} read${where}`, detail: "" }];
  }

  // Missing the same everywhere: say it once, as for a theme without modes.
  const first = gaps[0]!.missing.join("|");
  if (gaps.length === count && gaps.every((g) => g.missing.join("|") === first)) {
    return [missingFinding(gaps[0]!.missing)];
  }
  return [
    {
      severity: "error",
      title: `Theme is missing custom properties the components read in ${gaps.length} of its ${count} mode combinations`,
      detail: `${gaps.map((g) => `${g.name}: ${g.missing.join(", ")}`).join("\n")}\n\n${MISSING_ADVICE}`,
    },
  ];
}

interface Contract {
  tokens: string[];
}

/**
 * The contract, through the project's own library first. Core's contract is
 * one file whichever library resolves it, so another installed library is an
 * acceptable second source: in a monorepo whose root hoists a different one, a
 * real check beats "not checked".
 */
function readContract(project: Project, framework: Framework): Contract | undefined {
  for (const fw of [framework, ...FRAMEWORKS.filter((other) => other !== framework)]) {
    const path = findTokenContract(project.root, fw);
    if (!path) continue;
    try {
      return JSON.parse(readFileSync(path, "utf8")) as Contract;
    } catch {
      continue;
    }
  }
  return undefined;
}

// ─── 1b. Inverse sections ────────────────────────────────────────────────────

/**
 * Written out rather than imported: `INVERSE_TONE` is in `@ui-organized/tokens`'
 * main entry, and only its DOM-free `theme-document` entry is bundled in.
 */
const INVERSE_TONE = '[data-tone="inverse"]';

/**
 * A two-mode theme exported before the Theme Builder wrote inverse rules.
 *
 * A section marked `data-tone="inverse"` takes the other mode from whichever
 * stylesheet has inverse rules. The shipped tokens do, so against an old theme
 * the section silently shows the default palette in the other mode, not the
 * theme's. A single-mode theme has no other mode to give it, so it isn't asked.
 */
export function checkInverseTone(bundle: Bundle): Finding[] {
  const css = bundle.files.get("theme.css")!;
  const bothModes = css.includes('[data-theme="light"]') && css.includes('[data-theme="dark"]');
  if (!bothModes || css.includes(INVERSE_TONE)) return [];
  return [
    {
      severity: "warning",
      title: "Theme has no inverse-section rules",
      detail:
        `theme.css has light and dark blocks but no ${INVERSE_TONE} rules, so an inverse section ` +
        "(a block with tone=\"inverse\", or any element with that attribute) shows the default palette's other mode " +
        "instead of yours. Re-export the theme from the Theme Builder to add them.",
    },
  ];
}

// ─── 2. Fonts named but not loadable ─────────────────────────────────────────

/**
 * Every family the CSS names should have an entry in `fonts.ts`.
 *
 * This is the "copied theme.css, forgot fonts.ts" case, and it is invisible:
 * the head keeps loading the *previous* theme's typefaces (or none at all), the
 * new theme's metrics apply, and the result looks like a deliberate choice
 * rather than a missing file.
 */
export function checkFontsPresent(bundle: Bundle, fonts: BundleFont[]): Finding[] {
  const named = namedFontFamilies(bundle.files.get("theme.css")!);
  if (named.length === 0) return [];

  const covered = new Set(fonts.map((f) => f.family));
  const uncovered = named.filter((family) => !covered.has(family));

  if (uncovered.length === 0) {
    return [
      {
        severity: "pass",
        title: `Fonts declared for ${listed(named)}`,
        detail: "",
      },
    ];
  }

  return [
    {
      severity: "warning",
      title: `No stylesheet link for ${uncovered.join(", ")}`,
      detail:
        `theme.css sets ${uncovered.length === 1 ? "this family" : "these families"} but the bundle has no fonts.ts entry to load ${uncovered.length === 1 ? "it" : "them"}. ` +
        "The theme's sizes and weights will apply over a fallback typeface, which reads as intentional rather than broken. " +
        "Re-export from a current Theme Builder to get fonts.ts.",
    },
  ];
}

/** `a`, `a and b`, `a, b and c`. */
function listed(items: string[]): string {
  return items.length < 3 ? items.join(" and ") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

// ─── 3. Weights a family doesn't actually ship ───────────────────────────────

/**
 * Ask Google what each stylesheet really serves.
 *
 * The endpoint answers **200** for a weight a family does not have and simply
 * omits the `@font-face` rule, so a status check proves nothing — the only way
 * to know is to read the CSS back and compare. The browser then synthesises the
 * missing weight, which reads heavier and looser than a real cut.
 *
 * Network-dependent, so a failure here is reported as unknown rather than as a
 * problem with the theme.
 */
export async function checkFontWeights(
  fonts: BundleFont[],
  options: { offline: boolean },
): Promise<Finding[]> {
  if (options.offline || fonts.length === 0) return [];

  const findings: Finding[] = [];
  for (const font of fonts) {
    let served: Set<number>;
    try {
      const response = await fetch(font.href, {
        // Google serves woff2 @font-face rules only to browsers it recognises;
        // the default Node user-agent gets the older truetype payload, which
        // still lists the same weights.
        headers: { "user-agent": "Mozilla/5.0 (uiorg-cli)" },
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        findings.push({
          severity: "warning",
          title: `Couldn't verify ${font.family}`,
          detail: `${font.href} returned HTTP ${response.status}. The link in your document head will fail the same way.`,
        });
        continue;
      }
      const css = await response.text();
      served = new Set(
        [...css.matchAll(/font-weight:\s*(\d+)/g)].map((m) => Number(m[1])),
      );
    } catch (error) {
      findings.push({
        severity: "info",
        title: `Couldn't reach Google Fonts to verify ${font.family}`,
        detail: `${error instanceof Error ? error.message : String(error)}. Re-run with a connection, or --offline to skip.`,
      });
      continue;
    }

    const missing = font.weights.filter((w) => !served.has(w));
    if (missing.length === 0) continue;

    findings.push({
      severity: "warning",
      title: `${font.family} doesn't ship weight${missing.length > 1 ? "s" : ""} ${missing.join(", ")}`,
      detail:
        `The theme asks for ${font.weights.join(", ")}; Google serves ${[...served].sort((a, b) => a - b).join(", ") || "none"}. ` +
        `The browser will synthesise the rest rather than load a real face, which usually reads heavier and looser than the genuine cut. ` +
        `Pick a family with the full range, or reduce the theme's weights.`,
    });
  }
  return findings;
}

// ─── 4. Overrides later in the cascade ───────────────────────────────────────

/**
 * A `--type-font-*` declaration in the project's own CSS silently beats the
 * theme's, and loading the font does not fix it. Worth naming, because the
 * symptom — "my typeface didn't change" — points at the theme rather than at the
 * file that overrode it.
 */
export function checkCascade(project: Project, themeCssPath: string, bundleSource?: string): Finding[] {
  const offenders: string[] = [];
  // An unzipped bundle inside the project would otherwise report its own
  // theme.css as a conflicting override of itself.
  const bundleDir = bundleSource ? resolve(bundleSource) : undefined;

  for (const file of cssFilesIn(project)) {
    if (file === themeCssPath) continue;
    if (bundleDir && !relative(bundleDir, file).startsWith("..")) continue;
    let content: string;
    try {
      content = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    if (/(?:^|[;{])\s*--type-font-[\w-]+\s*:/m.test(content)) offenders.push(display(project, file));
  }

  if (offenders.length === 0) return [];

  return [
    {
      severity: "warning",
      title: "Another stylesheet sets --type-font-*",
      detail:
        `${offenders.join(", ")}\n\n` +
        "If any of these is imported after the theme it wins silently, and the typeface won't change no matter what the theme says. " +
        "Check your import order before assuming the theme is wrong.",
    },
  ];
}

const IGNORED_DIRS = new Set([
  "node_modules", ".git", "dist", "build", "out", ".next", "coverage", ".turbo",
  // The Angular CLI's own gitignored output (its .angular cache is a dot-dir).
  "out-tsc", "tmp", "bazel-out",
]);

/** Project-owned CSS files, excluding dependencies and build output. */
function cssFilesIn(project: Project): string[] {
  const out: string[] = [];

  const walk = (dir: string): void => {
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of entries) {
      if (IGNORED_DIRS.has(name) || name.startsWith(".")) continue;
      const path = join(dir, name);
      let stats;
      try {
        stats = statSync(path);
      } catch {
        continue;
      }
      if (stats.isDirectory()) walk(path);
      else if (name.endsWith(".css")) out.push(path);
    }
  };
  walk(project.root);
  return out;
}
