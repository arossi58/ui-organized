import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  filterDocument,
  mergeThemeDocuments,
  readThemeDocument,
  themeDocumentToCss,
} from "@ui-organized/tokens/theme-document";
import { declaredTokens, loadBundle } from "../src/bundle.js";
import { run } from "../src/index.js";
import { readZip } from "../src/zip.js";

/**
 * `uiorg theme` with mode groups: the multi-mode fixture (Brand {teal, violet}
 * × Color {light, dark}, built by the Theme Builder's code and merged), what
 * `--modes` and `--default` make of it, and coverage per combination.
 */

const FIXTURES = join(import.meta.dirname, "fixtures");
const MULTI = join(FIXTURES, "multi-mode-theme.zip");
const LIGHT_DARK = join(FIXTURES, "kitchen-sink-teal-theme.zip");
/** What both fixtures declare: the Light/Dark one predates the chart colours. */
const LIGHT_DARK_TOKENS = declaredTokens(loadBundle(LIGHT_DARK).files.get("theme.css")!);
const CONTRACT = [...declaredTokens(loadBundle(MULTI).files.get("theme.css")!)].filter((t) =>
  LIGHT_DARK_TOKENS.has(t),
);

type Doc = Record<string, any>;

let root: string;
let out: string[];
let err: string[];

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "uiorg-modes-"));
  out = [];
  err = [];
  vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
    out.push(String(chunk));
    return true;
  });
  vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
    err.push(String(chunk));
    return true;
  });
  // A React app with core's contract: every token the fixture declares.
  const pkg = (dir: string, json: object, files: Record<string, string> = {}) => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "package.json"), JSON.stringify(json));
    for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  };
  pkg(root, { dependencies: { "@ui-organized/react": "^6.1.0" } });
  pkg(join(root, "node_modules", "@ui-organized", "react"), {
    name: "@ui-organized/react",
    version: "6.1.0",
  });
  pkg(
    join(root, "node_modules", "@ui-organized", "core"),
    { name: "@ui-organized/core", version: "6.1.0" },
    { "token-contract.json": JSON.stringify({ tokens: CONTRACT }) },
  );
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "src", "main.tsx"), "");
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

const stdout = (): string => out.join("").replace(/\u001b\[\d+m/g, "");
const stderr = (): string => err.join("");
const theme = (bundle: string, ...args: string[]) =>
  run(["theme", bundle, "--cwd", root, "--offline", ...args]);
const written = (path: string): string => readFileSync(join(root, path), "utf8");

/** The fixture unzipped into a folder, to edit. */
function unzipped(zip = MULTI): string {
  const dir = mkdtempSync(join(root, "bundle-"));
  for (const entry of readZip(readFileSync(zip))) writeFileSync(join(dir, entry.name), entry.data);
  return dir;
}

function multiDoc(): Doc {
  return JSON.parse(loadBundle(MULTI).files.get("theme.json")!);
}

describe("applying a theme with mode groups", () => {
  it("checks every combination, and prints how to switch them", async () => {
    expect(await theme(MULTI)).toBe(0);
    const text = stdout();
    expect(text).toContain("· Modes: Brand (teal*, violet) · Color (light*, dark)");
    expect(text).toContain(
      `✓ Theme covers all ${CONTRACT.length} tokens @ui-organized/react's components read in all 4 mode combinations`,
    );
    expect(text).toContain("✓ Fonts declared for Oswald, Inter and Fraunces");
    expect(text).toContain('      <html data-brand="teal" data-theme="light">');
    expect(text).toContain(
      'document.documentElement.dataset.brand = "violet"; // Brand: "teal" | "violet"',
    );
    // Copied as the bundle has it: no flag asked for a rebuild.
    expect(written("src/styles/theme.css")).toBe(loadBundle(MULTI).files.get("theme.css"));
  });

  it("gives a Light/Dark theme no mode step, and checks Light and Dark apart", async () => {
    expect(await theme(LIGHT_DARK)).toBe(0);
    const text = stdout();
    expect(text).toContain("· Modes: Color (light*, dark)");
    expect(text).toMatch(
      /✓ Theme covers all \d+ tokens @ui-organized\/react's components read in both Light and Dark/,
    );
    expect(text).not.toContain("Pick the modes");
  });

  it("names the combination a theme.json leaves a token out of", async () => {
    // theme.css as a whole still declares it, in the other three.
    const dir = unzipped();
    const doc = multiDoc();
    delete doc.color.violet.dark.surface.base;
    writeFileSync(join(dir, "theme.json"), JSON.stringify(doc));

    expect(await theme(dir)).toBe(0);
    expect(stdout()).toContain("! theme.json doesn't read");
    expect(stdout()).toContain(
      "color.violet.dark: missing --color-surface-base, which color.teal.light declares",
    );
  });

  it("refuses a theme every combination of which lacks a required token", async () => {
    const dir = unzipped();
    const doc = multiDoc();
    for (const brand of ["teal", "violet"]) {
      for (const mode of ["light", "dark"]) delete doc.color[brand][mode].surface.base;
    }
    writeFileSync(join(dir, "theme.json"), JSON.stringify(doc));
    writeFileSync(join(dir, "theme.css"), themeDocumentToCss(doc));

    expect(await theme(dir)).toBe(1);
    expect(stdout()).toContain("✗ Theme is missing 1 custom property the components read");
    expect(stdout()).toContain("--color-surface-base");
  });
});

describe("theme.css against theme.json", () => {
  it("warns when they differ, and checks the stylesheet as a whole", async () => {
    const dir = unzipped();
    const css = readFileSync(join(dir, "theme.css"), "utf8");
    writeFileSync(join(dir, "theme.css"), css.replace(/(--color-[\w-]+): [^;]+;/, "$1: hotpink;"));

    expect(await theme(dir)).toBe(0);
    const text = stdout();
    expect(text).toContain("! theme.css doesn't match theme.json");
    expect(text).toMatch(/Only in theme\.css: --color-[\w-]+: hotpink/);
    expect(text).toContain(
      `✓ Theme covers all ${CONTRACT.length} tokens @ui-organized/react's components read\n`,
    );
  });

  it("says what --modes drops when it rebuilds an edited theme.css", async () => {
    const dir = unzipped();
    const css = readFileSync(join(dir, "theme.css"), "utf8");
    writeFileSync(join(dir, "theme.css"), css.replace(/(--color-[\w-]+): [^;]+;/, "$1: hotpink;"));

    expect(await theme(dir, "--default", "violet")).toBe(0);
    expect(stdout()).toContain(
      "! theme.css doesn't match theme.json, and --default rebuilds it from theme.json",
    );
    expect(written("src/styles/theme.css")).not.toContain("hotpink");
  });

  it("doesn't count a Light/Dark theme's missing inverse rules as a difference", async () => {
    // The fixture predates inverse rules; their own check says so.
    expect(await theme(LIGHT_DARK)).toBe(0);
    expect(stdout()).toContain("! Theme has no inverse-section rules");
    expect(stdout()).not.toContain("doesn't match theme.json");
  });

  it("warns about a theme.json that doesn't read, and applies theme.css anyway", async () => {
    const dir = unzipped();
    writeFileSync(join(dir, "theme.json"), "{ not json");
    expect(await theme(dir)).toBe(0);
    expect(stdout()).toContain("! theme.json doesn't read");
    expect(stdout()).toContain("It isn't valid JSON");
  });
});

describe("--modes and --default", () => {
  it("--modes keeps one brand: a Light/Dark theme, with that brand's values and fonts", async () => {
    expect(await theme(MULTI, "--modes", "violet")).toBe(0);
    const text = stdout();
    expect(text).toContain("· Modes: Color (light*, dark)");
    expect(text).toContain(
      "Brand: only violet is kept, so its values are the theme's and data-brand does nothing.",
    );
    expect(text).not.toContain("Pick the modes");

    const json = JSON.parse(written("src/styles/theme.json"));
    const ext = json.$extensions["com.ui-organized.theme-builder"];
    expect(ext.version).toBeUndefined();
    expect(ext.exportDefaultMode).toBe("light");
    expect(ext.brand.family).toBe("violet");
    expect(json).toEqual(filterDocument(multiDoc(), { filter: { brand: ["violet"] } }));

    const css = written("src/styles/theme.css");
    expect(css).not.toContain("data-brand");
    expect(css).toBe(themeDocumentToCss(multiDoc(), { filter: { brand: ["violet"] } }));
    const fonts = written("src/fonts.ts");
    expect(fonts).toContain('family: "Fraunces"');
    expect(fonts).not.toContain('family: "Oswald"');
  });

  it("--modes keeps one colour mode, across both brands", async () => {
    expect(await theme(MULTI, "--modes", "theme:dark")).toBe(0);
    expect(stdout()).toContain("· Modes: Brand (teal*, violet) · Color (dark*)");
    expect(stdout()).toContain("in both Teal · Dark and Violet · Dark");
    expect(written("src/styles/theme.css")).not.toContain('data-theme="light"');
  });

  it("--default moves the defaults, and keeps every brand's fonts", async () => {
    expect(await theme(MULTI, "--default", "brand:violet,theme:dark")).toBe(0);
    expect(stdout()).toContain("· Modes: Brand (teal, violet*) · Color (light, dark*)");
    const model = readThemeDocument(JSON.parse(written("src/styles/theme.json")));
    expect(model.groups.map((g) => g.default)).toEqual(["violet", "dark"]);
    expect(written("src/styles/theme.css")).toBe(
      themeDocumentToCss(multiDoc(), { defaults: { brand: "violet", theme: "dark" } }),
    );
    for (const family of ["Oswald", "Inter", "Fraunces"]) {
      expect(written("src/fonts.ts")).toContain(`family: "${family}"`);
    }
  });

  it("takes the flags more than once, and both together", async () => {
    expect(
      await theme(MULTI, "--modes", "brand:teal,violet", "--modes", "dark", "--default", "violet"),
    ).toBe(0);
    expect(stdout()).toContain("· Modes: Brand (teal, violet*) · Color (dark*)");
  });

  it("asks which group a mode id two groups share belongs to", async () => {
    // A brand group whose modes are called light and dark, beside the colour group's.
    const multi = multiDoc();
    const [teal, violet] = ["teal", "violet"].map((id) =>
      filterDocument(multi, { filter: { brand: [id] } }),
    );
    const { doc } = mergeThemeDocuments(
      [
        { doc: teal, modeId: "light" },
        { doc: violet, modeId: "dark" },
      ],
      { group: { id: "brand" } },
    );
    const dir = mkdtempSync(join(root, "bundle-"));
    writeFileSync(join(dir, "theme.json"), JSON.stringify(doc));
    writeFileSync(join(dir, "theme.css"), themeDocumentToCss(doc));

    expect(await theme(dir, "--modes", "dark")).toBe(2);
    expect(stderr()).toContain(
      '--modes dark: Brand and Color both have a mode "dark". Say which: brand:dark or theme:dark.',
    );
    expect(await theme(dir, "--modes", "theme:dark")).toBe(0);
  });

  it("names a group or mode the theme doesn't have, and writes nothing", async () => {
    expect(await theme(MULTI, "--modes", "density:compact,hc")).toBe(2);
    expect(stderr()).toContain(
      '--modes density:compact: this theme has no "density" group. Its groups: brand (teal, violet), theme (light, dark).',
    );
    expect(stderr()).toContain('--modes hc: this theme has no mode "hc".');
    expect(existsSync(join(root, "src", "styles"))).toBe(false);
  });

  it("refuses a default the kept modes leave out, and two defaults for one group", async () => {
    expect(await theme(MULTI, "--modes", "teal", "--default", "violet")).toBe(2);
    expect(stderr()).toContain('Brand: the default "violet" isn\'t one of the modes kept');
    err.length = 0;
    expect(await theme(MULTI, "--default", "teal,violet")).toBe(2);
    expect(stderr()).toContain("--default names two Brand modes, teal and violet");
  });

  it("needs theme.json, and says so", async () => {
    const dir = mkdtempSync(join(root, "bundle-"));
    writeFileSync(join(dir, "theme.css"), loadBundle(MULTI).files.get("theme.css")!);
    expect(await theme(dir, "--modes", "teal")).toBe(2);
    expect(stderr()).toContain("--modes reads the bundle's theme.json");
  });

  it("stops at a theme.json that doesn't read", async () => {
    const dir = unzipped();
    writeFileSync(join(dir, "theme.json"), "{ not json");
    expect(await theme(dir, "--modes", "teal")).toBe(1);
    expect(stderr()).toContain("Can't apply --modes: theme.json doesn't read.");
  });

  it("--check reports the rebuilt theme and writes nothing", async () => {
    expect(await theme(MULTI, "--modes", "teal", "--check")).toBe(0);
    expect(stdout()).toContain("· Modes: Color (light*, dark)");
    expect(existsSync(join(root, "src", "styles"))).toBe(false);
  });
});
