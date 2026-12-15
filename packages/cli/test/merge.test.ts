import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BUILDER_EXTENSION,
  filterDocument,
  fontsModuleSource,
  mergeThemeDocuments,
  readThemeDocument,
  themeDocumentToCss,
  themeFontsFromDocument,
} from "@ui-organized/tokens/theme-document";
import { loadBundle } from "../src/bundle.js";
import { run } from "../src/index.js";

/**
 * `uiorg theme merge`: two Light/Dark exports into one theme with a Brand
 * group. The inputs are the multi-mode fixture split back into its brands, so
 * merging them is checked against the document they came from.
 */

const MULTI = join(import.meta.dirname, "fixtures", "multi-mode-theme.zip");

type Doc = Record<string, any>;

let work: string;
let cwd: string;
let out: string[];
let err: string[];

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "uiorg-merge-"));
  cwd = process.cwd();
  process.chdir(work);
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
});
afterEach(() => {
  vi.restoreAllMocks();
  process.chdir(cwd);
  rmSync(work, { recursive: true, force: true });
});

const stdout = (): string => out.join("").replace(/\u001b\[\d+m/g, "");
const stderr = (): string => err.join("");
const merge = (...args: string[]) => run(["theme", "merge", ...args]);

const multi = (): Doc => JSON.parse(loadBundle(MULTI).files.get("theme.json")!);

/** One brand of the fixture as its own Light/Dark bundle, the way the Theme Builder exports one. */
function brandBundle(brand: "teal" | "violet", name: string, edit?: (doc: Doc) => void): string {
  const doc: Doc = filterDocument(multi(), { filter: { brand: [brand] } });
  doc.$extensions[BUILDER_EXTENSION].themeName = name;
  edit?.(doc);
  const dir = join(work, name.toLowerCase());
  mkdirSync(dir);
  writeFileSync(join(dir, "theme.json"), JSON.stringify(doc, null, 2) + "\n");
  writeFileSync(join(dir, "theme.css"), themeDocumentToCss(doc));
  writeFileSync(join(dir, "fonts.ts"), fontsModuleSource(themeFontsFromDocument(doc)));
  writeFileSync(join(dir, "icons.ts"), loadBundle(MULTI).files.get("icons.ts")!);
  return dir;
}

describe("uiorg theme merge", () => {
  it("writes one theme with a mode per input, ready for uiorg theme", async () => {
    const acme = brandBundle("teal", "Acme");
    const globex = brandBundle("violet", "Globex");
    expect(await merge("acme", "globex", "--group", "brand")).toBe(0);

    const text = stdout();
    expect(text).toContain("✓ Merged into Brand (data-brand): acme*, globex");
    expect(text).toContain(
      "Differs by brand: color, type, border-radius, component. The same in every brand: spacing.",
    );
    expect(text).toContain("· Modes: Brand (acme*, globex) · Color (light*, dark)");
    expect(text).toContain("Next: uiorg theme ./acme-globex-theme");

    const dir = join(work, "acme-globex-theme");
    expect(readdirSync(dir).sort()).toEqual([
      "README.md",
      "fonts.ts",
      "icons.ts",
      "theme.css",
      "theme.json",
    ]);
    // The fixture's React-typed icons.ts comes out import-free, as \`uiorg theme\`
    // would write it, so the merged folder works in every library as it stands.
    const icons = readFileSync(join(dir, "icons.ts"), "utf8");
    expect(icons).not.toMatch(/^import\b/m);
    expect(icons).toContain("export const iconConfig: ThemeIconConfig = {");
    const doc = JSON.parse(readFileSync(join(dir, "theme.json"), "utf8"));
    const expected = mergeThemeDocuments(
      [
        {
          doc: JSON.parse(readFileSync(join(acme, "theme.json"), "utf8")),
          modeId: "acme",
          name: "Acme",
        },
        {
          doc: JSON.parse(readFileSync(join(globex, "theme.json"), "utf8")),
          modeId: "globex",
          name: "Globex",
        },
      ],
      { group: { id: "brand" }, themeName: "Acme + Globex" },
    ).doc;
    expect(doc).toEqual(expected);
    expect(readFileSync(join(dir, "theme.css"), "utf8")).toBe(themeDocumentToCss(doc));
    // The same tokens the fixture's brands had, under the new mode names.
    const merged = readThemeDocument(doc);
    const original = readThemeDocument(multi());
    expect(merged.vars.color["globex|dark"]).toEqual(original.vars.color["violet|dark"]);
    for (const family of ["Oswald", "Inter", "Fraunces"]) {
      expect(readFileSync(join(dir, "fonts.ts"), "utf8")).toContain(`family: "${family}"`);
    }
    const readme = readFileSync(join(dir, "README.md"), "utf8");
    expect(readme).toContain("| Brand | `data-brand` | acme (default); globex |");
    expect(readme).toContain("npx @ui-organized/cli theme ./acme-globex-theme --modes brand:acme");

    // And it applies, checked per combination.
    const app = join(work, "app");
    mkdirSync(app);
    writeFileSync(
      join(app, "package.json"),
      JSON.stringify({ dependencies: { "@ui-organized/react": "^6" } }),
    );
    out.length = 0;
    expect(await run(["theme", "./acme-globex-theme", "--cwd", app, "--offline"])).toBe(0);
    expect(stdout()).toContain("· Modes: Brand (acme*, globex) · Color (light*, dark)");
    expect(stdout()).not.toContain("doesn't match theme.json");
  });

  it("takes names, a group name and a folder", async () => {
    brandBundle("teal", "Acme");
    brandBundle("violet", "Globex");
    expect(
      await merge(
        "acme",
        "globex",
        "--group",
        "brand",
        "--group-name",
        "Company",
        "--names",
        "Day One,Night Shift",
        "--out",
        "out",
      ),
    ).toBe(0);
    expect(stdout()).toContain("✓ Merged into Company (data-brand): day-one*, night-shift");
    expect(stdout()).toContain("Next: uiorg theme ./out");
    const groups = readThemeDocument(
      JSON.parse(readFileSync(join(work, "out", "theme.json"), "utf8")),
    ).groups;
    expect(groups[0]!.modes.map((m) => m.name)).toEqual(["Day One", "Night Shift"]);
  });

  it("refuses a folder that isn't empty, unless forced", async () => {
    brandBundle("teal", "Acme");
    brandBundle("violet", "Globex");
    mkdirSync(join(work, "taken"));
    writeFileSync(join(work, "taken", "keep.txt"), "mine");
    expect(await merge("acme", "globex", "--group", "brand", "--out", "taken")).toBe(1);
    expect(stdout()).toContain("✗ Not written — ./taken isn't empty.");
    expect(existsSync(join(work, "taken", "theme.json"))).toBe(false);

    expect(await merge("acme", "globex", "--group", "brand", "--out", "taken", "--force")).toBe(0);
    expect(existsSync(join(work, "taken", "theme.json"))).toBe(true);
    expect(readFileSync(join(work, "taken", "keep.txt"), "utf8")).toBe("mine");
  });

  it("--check writes nothing", async () => {
    brandBundle("teal", "Acme");
    brandBundle("violet", "Globex");
    expect(await merge("acme", "globex", "--group", "brand", "--check")).toBe(0);
    expect(stdout()).toContain("Would write");
    expect(existsSync(join(work, "acme-globex-theme"))).toBe(false);
  });

  it("warns that icons can't differ by mode, and keeps the first theme's", async () => {
    brandBundle("teal", "Acme");
    brandBundle("violet", "Globex", (doc) => {
      doc.$extensions[BUILDER_EXTENSION].icons.library = "tabler";
    });
    expect(await merge("acme", "globex", "--group", "brand")).toBe(0);
    expect(stdout()).toContain("! The themes pick different icons; the merged theme uses Acme's");
    expect(stdout()).toContain("Globex: tabler");
  });

  it("refuses themes whose colour modes don't line up", async () => {
    brandBundle("teal", "Acme");
    const dark = join(work, "dark");
    mkdirSync(dark);
    const doc = filterDocument(multi(), { filter: { brand: ["violet"], theme: ["dark"] } });
    writeFileSync(join(dark, "theme.json"), JSON.stringify(doc));
    writeFileSync(join(dark, "theme.css"), themeDocumentToCss(doc));
    expect(await merge("acme", "dark", "--group", "brand", "--names", "Acme,Dark")).toBe(1);
    expect(stderr()).toContain("✗ Can't merge these themes:");
    expect(stderr()).toMatch(/Color modes \(dark\) don't match Acme's \(light, dark\)/);
  });

  it("asks for --names when two themes would be the same mode", async () => {
    brandBundle("teal", "Acme");
    const again = join(work, "again");
    mkdirSync(again);
    for (const file of ["theme.json", "theme.css"]) {
      writeFileSync(join(again, file), readFileSync(join(work, "acme", file)));
    }
    expect(await merge("acme", "again", "--group", "brand")).toBe(2);
    expect(stderr()).toContain('Two of these themes would both be the mode "acme"');
    expect(stderr()).toContain("--names");
  });

  it("needs each input's theme.json", async () => {
    brandBundle("teal", "Acme");
    const bare = join(work, "bare");
    mkdirSync(bare);
    writeFileSync(join(bare, "theme.css"), ":root {}");
    expect(await merge("acme", "bare", "--group", "brand")).toBe(1);
    expect(stderr()).toContain("bare has no theme.json");
  });

  it("explains its usage errors", async () => {
    expect(await merge("a", "b")).toBe(2);
    expect(stderr()).toContain("theme merge needs --group");
    err.length = 0;
    expect(await merge("a", "--group", "brand")).toBe(2);
    expect(stderr()).toContain("at least two theme bundles");
    err.length = 0;
    expect(await merge("a", "b", "--group", "brand", "--names", "One")).toBe(2);
    expect(stderr()).toContain("--names lists 1 name for 2 themes");
  });

  it("asks before treating a folder called merge as the command", async () => {
    mkdirSync(join(work, "merge"));
    expect(await run(["theme", "merge"])).toBe(2);
    expect(stderr()).toContain("uiorg theme ./merge");
  });
});

describe("merging exports from different Theme Builder versions", () => {
  const OLD = join(import.meta.dirname, "fixtures", "kitchen-sink-teal-theme.zip");

  // The merge's own error listed every token theme.json "declares … which the
  // other doesn't", which read as a broken file rather than an old one.
  it("names the older theme and says to re-export it", async () => {
    const current = brandBundle("violet", "Globex");
    expect(await merge(OLD, current, "--group", "brand", "--names", "Acme,Globex")).toBe(1);
    const text = stderr();
    expect(text).toContain("Acme comes from an older Theme Builder than Globex.");
    expect(text).toContain("It is missing chart colours Globex declares: --color-chart-1");
    expect(text).toContain("Re-export it from the current Theme Builder, then merge again.");
    expect(text).not.toContain("can't be written as CSS");
    expect(readdirSync(work)).not.toContain("acme-globex-theme");
  });
});
