import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { declaredTokens, loadBundle } from "../src/bundle.js";
import { run } from "../src/index.js";
import { findPreset, pickPreset, themePresets } from "../src/presets.js";
import { LIBRARIES, type Framework } from "../src/project.js";
import { readZip } from "../src/zip.js";

/**
 * `uiorg theme` end to end, once per library, against the real Theme Builder
 * fixture. The steps it prints were React's whatever the project was, and its
 * icons.ts failed to compile anywhere else, so each library is run for real
 * and its output read back.
 */

const FIXTURE = join(import.meta.dirname, "fixtures", "kitchen-sink-teal-theme.zip");
const THEME_TOKENS = [...declaredTokens(loadBundle(FIXTURE).files.get("theme.css")!)];

let root: string;
let out: string[];
let err: string[];

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "uiorg-theme-"));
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
  rmSync(root, { recursive: true, force: true });
});

const stdout = (): string => out.join("").replace(/\u001b\[\d+m/g, "");

function writePackage(
  dir: string,
  pkg: Record<string, unknown>,
  files: Record<string, string> = {},
): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), JSON.stringify(pkg));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
}

/** An app on `framework`, installed, with core's contract beside it. */
function app(
  framework: Framework,
  {
    deps = {},
    contract = THEME_TOKENS,
  }: { deps?: Record<string, string>; contract?: string[] } = {},
): void {
  writePackage(root, { dependencies: { [LIBRARIES[framework]]: "^6.1.0", ...deps } });
  writePackage(join(root, "node_modules", LIBRARIES[framework]), {
    name: LIBRARIES[framework],
    version: "6.1.0",
  });
  writePackage(
    join(root, "node_modules", "@ui-organized", "core"),
    { name: "@ui-organized/core", version: "6.1.0" },
    { "token-contract.json": JSON.stringify({ tokens: contract }) },
  );
  mkdirSync(join(root, "src"), { recursive: true });
  writeFileSync(join(root, "src", framework === "react" ? "main.tsx" : "main.ts"), "");
}

const theme = (...args: string[]) => run(["theme", FIXTURE, "--cwd", root, "--offline", ...args]);

/** The fixture, unzipped into a folder outside the project, without `file`. */
function bundleWithout(file: string): string {
  const bundle = mkdtempSync(join(tmpdir(), "uiorg-bundle-"));
  for (const entry of readZip(readFileSync(FIXTURE)))
    if (entry.name !== file) writeFileSync(join(bundle, entry.name), entry.data);
  return bundle;
}

/**
 * The icons.ts the CLI wrote: the fixture's react-typed copy, rewritten so it
 * imports nothing and keeps the theme's values.
 */
function expectNeutralIcons(): void {
  const written = readFileSync(join(root, "src", "icons.ts"), "utf8");
  expect(written).not.toMatch(/^import\b/m);
  expect(written).not.toContain("@ui-organized/react");
  expect(written).toContain('library: "lucide",');
  expect(written).toContain("export const iconConfig: ThemeIconConfig = {");
}

describe("the pre-made themes", () => {
  const PACKAGES = join(import.meta.dirname, "..", "..");
  /** What the library's own components, table, charts and blocks read, from this checkout. */
  const contractOf = (framework: Framework): string[] => [
    ...new Set(
      ["", "-table", "-charts", "-blocks"].flatMap(
        (part) =>
          (
            JSON.parse(
              readFileSync(join(PACKAGES, `${framework}${part}`, "token-contract.json"), "utf8"),
            ) as { tokens: string[] }
          ).tokens,
      ),
    ),
  ];
  const named = (...args: string[]) => run(["theme", ...args, "--cwd", root, "--offline"]);

  for (const framework of ["react", "svelte", "vue", "angular"] as const) {
    it(`cover every token ${framework}'s components, table, charts and blocks read`, async () => {
      app(framework, { contract: contractOf(framework) });
      for (const { id, name } of themePresets()) {
        out = [];
        expect(await named(id), id).toBe(0);
        const text = stdout();
        expect(text).toContain(`applying the ${name} theme`);
        expect(text).toMatch(
          new RegExp(`✓ Theme covers all \\d+ tokens @ui-organized/${framework}'s components read`),
        );
        expect(text, id).not.toMatch(/^\s*[✗]/m);
        expect(readFileSync(join(root, "src", "styles", "theme.css"), "utf8")).toBe(
          readFileSync(join(PACKAGES, "cli", "themes", id, "theme.css"), "utf8"),
        );
      }
    });
  }

  it("are listed with what each looks like", async () => {
    expect(await run(["theme", "list"])).toBe(0);
    for (const { id, description } of themePresets()) {
      expect(stdout()).toMatch(new RegExp(`^  ${id} +${description}$`, "m"));
    }
  });

  it("give way to a bundle of the same name, but not to any folder", () => {
    const here = mkdtempSync(join(tmpdir(), "uiorg-clash-"));
    const previous = process.cwd();
    process.chdir(here);
    try {
      mkdirSync(join(here, "soft"));
      expect(findPreset("soft")?.name).toBe("Soft");
      expect(findPreset("Soft")?.name).toBe("Soft");
      writeFileSync(join(here, "soft", "theme.css"), ":root {}");
      expect(findPreset("soft")).toBeUndefined();
      expect(findPreset("./my-theme")).toBeUndefined();
    } finally {
      process.chdir(previous);
      rmSync(here, { recursive: true, force: true });
    }
  });

  it("are named when a word matches none of them", async () => {
    app("react");
    expect(await named("brutal")).toBe(1);
    expect(err.join("")).toContain("The pre-made themes are default, soft, sharp");
  });

  it("answer create's question by number, by name, or with Enter", () => {
    expect(pickPreset("")?.id).toBe("default");
    expect(pickPreset("2")?.id).toBe("soft");
    expect(pickPreset(" Brutalist ")?.id).toBe("brutalist");
    expect(pickPreset("7")).toBeUndefined();
    expect(pickPreset("0")).toBeUndefined();
  });

  it("replace the README an export came with, and no other", async () => {
    app("react");
    const readme = join(root, "src", "styles", "README.md");
    mkdirSync(join(root, "src", "styles"), { recursive: true });
    writeFileSync(readme, "# Our styles\n");
    expect(await named("soft")).toBe(0);
    expect(readFileSync(readme, "utf8")).toBe("# Our styles\n");
    cpSync(join(PACKAGES, "cli", "themes", "soft", "README.md"), readme);
    expect(await named("ink")).toBe(0);
    expect(readFileSync(readme, "utf8")).toMatch(/^# Ink\n/);
  });
});

describe("uiorg theme, per library", () => {
  it("React: its stylesheets, icons.ts and the IconProvider that uses it", async () => {
    app("react");
    expect(await theme()).toBe(0);
    const text = stdout();
    expect(text).toMatch(/✓ Theme covers all \d+ tokens @ui-organized\/react's components read/);
    expect(text).toMatch(/import '@ui-organized\/tokens\/variables\.css' +\/\/ 1\. token baseline/);
    expect(text).toMatch(/import '@ui-organized\/react\/styles' +\/\/ 2\. component styles/);
    expect(text).toMatch(/import '\.\/styles\/theme\.css' +\/\/ 3\. your theme, last so it wins/);
    expect(text).toContain("both declare on :root");
    expect(text).toContain("npm install lucide-react");
    expect(text).toContain("import '@ui-organized/react/icons/lucide'");
    // The step that was missing: without it, the icons.ts just written is unused.
    expect(text).toContain("import { iconConfig } from './icons'");
    expect(text).toContain("<IconProvider {...iconConfig}>");
    expect(existsSync(join(root, "src", "icons.ts"))).toBe(true);
  });

  it("Svelte: styles.css, its own icon package, and an IconProvider fed by icons.ts", async () => {
    app("svelte");
    expect(await theme()).toBe(0);
    const text = stdout();
    expect(text).toMatch(/import '@ui-organized\/svelte\/styles\.css' +\/\/ 2\. component styles/);
    expect(text).toContain("npm install @lucide/svelte");
    expect(text).toContain("import '@ui-organized/svelte/icons/lucide'");
    expect(text).toContain("import { IconProvider } from '@ui-organized/svelte'");
    expect(text).toContain("import { iconConfig } from './icons'");
    expect(text).toContain("<IconProvider {...iconConfig}>");
    expectNeutralIcons();
  });

  it("Svelte: a bundle without icons.ts gets the theme's values as props", async () => {
    app("svelte");
    expect(await run(["theme", bundleWithout("icons.ts"), "--cwd", root, "--offline"])).toBe(0);
    const text = stdout();
    expect(text).toContain('library="lucide"');
    expect(text).toContain('style="outline"');
    expect(text).toContain("baseSize={24}");
    // Off in this theme, and off is the default: a bare attribute would turn it on.
    expect(text).not.toContain("strokeAdjustment");
    expect(existsSync(join(root, "src", "icons.ts"))).toBe(false);
  });

  it("Svelte: names a theme's Heroicons as having no adapter, and prints no subpath for it", async () => {
    app("svelte");
    const bundle = join(root, "bundle");
    mkdirSync(bundle);
    for (const entry of readZip(readFileSync(FIXTURE)))
      writeFileSync(join(bundle, entry.name), entry.data);
    const json = JSON.parse(readFileSync(join(bundle, "theme.json"), "utf8"));
    json.$extensions["com.ui-organized.theme-builder"].icons.library = "heroicons";
    writeFileSync(join(bundle, "theme.json"), JSON.stringify(json));

    expect(await run(["theme", bundle, "--cwd", root, "--offline"])).toBe(0);
    const text = stdout();
    expect(text).toContain("! @ui-organized/svelte has no heroicons adapter");
    expect(text).not.toContain("icons/heroicons");
    expect(text).not.toContain("<IconProvider");
  });

  it("Vue: styles.css, and icons.ts's fields bound by name, icon-style rather than style", async () => {
    app("vue");
    expect(await theme()).toBe(0);
    const text = stdout();
    expect(text).toMatch(/import '@ui-organized\/vue\/styles\.css' +\/\/ 2\. component styles/);
    expect(text).toContain("npm install @lucide/vue");
    expect(text).toContain("import { iconConfig } from './icons'");
    // v-bind would spread `style`, which Vue normalises to {} before props see it.
    expect(text).toContain(':icon-style="iconConfig.style"');
    expect(text).toContain(':base-size="iconConfig.baseSize"');
    expect(text).not.toContain('v-bind="iconConfig"');
    expectNeutralIcons();
  });

  it("Vue: a bundle without icons.ts gets icon-style as a literal prop", async () => {
    app("vue");
    expect(await run(["theme", bundleWithout("icons.ts"), "--cwd", root, "--offline"])).toBe(0);
    const text = stdout();
    expect(text).toContain('icon-style="outline"');
    expect(text).toContain(':base-size="24"');
    expect(text).not.toMatch(/[^-]style="outline"/);
  });

  /**
   * Unpinned, the token baseline reads the page as dark, so a light theme's
   * inverse sections came out light-on-light. The step comes straight after
   * the stylesheets, and names the page Vite serves.
   */
  it("Vue: pins the theme's default mode on index.html, after the stylesheets", async () => {
    app("vue");
    writeFileSync(join(root, "index.html"), "<!doctype html>");
    expect(await theme()).toBe(0);
    const text = stdout();
    expect(text).toContain(
      "2. Pin the theme's default mode on your page's root element, in index.html:",
    );
    expect(text).toContain('      <html lang="en" data-theme="light">');
    expect(text).toContain("document.documentElement.setAttribute('data-theme', 'dark')");
  });

  it("Vue: plans icons.ts beside fonts.ts, as React does", async () => {
    app("vue");
    expect(await theme("--check")).toBe(0);
    expect(stdout()).toContain("+ src/styles/theme.css");
    expect(stdout()).toContain("+ src/fonts.ts");
    expect(stdout()).toContain("+ src/icons.ts");
    expect(existsSync(join(root, "src", "icons.ts"))).toBe(false);
  });

  it("Angular CLI: the angular.json styles array, keeping the app's own stylesheet last", async () => {
    app("angular", { deps: { "@angular/core": "^21.2.0" } });
    writeFileSync(
      join(root, "angular.json"),
      JSON.stringify({
        projects: {
          "my-app": { architect: { build: { options: { styles: ["src/styles.scss"] } } } },
        },
      }),
    );
    mkdirSync(join(root, "src", "app"));
    writeFileSync(join(root, "src", "app", "app.config.ts"), "");

    expect(await theme()).toBe(0);
    const text = stdout();
    expect(text).toContain("projects › my-app › architect › build › options");
    expect(text).toContain(
      [
        '      "styles": [',
        '        "@ui-organized/tokens/variables.css",',
        '        "@angular/cdk/overlay-prebuilt.css",',
        '        "@ui-organized/angular/styles.css",',
        '        "@ui-organized/angular/overlay.css",',
        '        "src/styles/theme.css",',
        '        "src/styles.scss"',
        "      ]",
      ].join("\n"),
    );
    expect(text).not.toContain("import '@ui-organized/tokens/variables.css'");
    // @ng-icons 35+ needs Angular 22.
    expect(text).toContain("npm install @ng-icons/lucide@34");
    expect(text).toContain("the providers in src/app/app.config.ts");
    // From app.config.ts, one folder down from the entry.
    expect(text).toContain("import { iconConfig } from '../icons'");
    expect(text).toContain("provideIconConfig(iconConfig),");
    expect(text).toContain(
      "Pin the theme's default mode on your page's root element, in src/index.html:",
    );
    expect(text).toContain('      <html lang="en" data-theme="light">');
    expectNeutralIcons();
  });

  it("Angular CLI: a bundle without icons.ts gets the theme's values in provideIconConfig", async () => {
    app("angular", { deps: { "@angular/core": "^21.2.0" } });
    writeFileSync(join(root, "angular.json"), JSON.stringify({ projects: {} }));
    expect(await run(["theme", bundleWithout("icons.ts"), "--cwd", root, "--offline"])).toBe(0);
    const text = stdout();
    expect(text).toContain("provideIconConfig({");
    expect(text).toContain("  library: 'lucide',");
    expect(text).toContain("  strokeAdjustment: false,");
  });

  it("Angular on Vite: the same stylesheets as imports", async () => {
    app("angular");
    expect(await theme()).toBe(0);
    const text = stdout();
    expect(text).toMatch(
      /import '@angular\/cdk\/overlay-prebuilt\.css' +\/\/ 2\. the CDK's overlay pane/,
    );
    expect(text).toMatch(
      /import '@ui-organized\/angular\/overlay\.css' +\/\/ 4\. overlay stacking/,
    );
    expect(text).toMatch(/import '\.\/styles\/theme\.css' +\/\/ 5\. your theme, last so it wins/);
    expect(text).toContain("npm install @ng-icons/lucide\n");
    expect(text).toContain("bootstrapApplication's providers");
  });

  it("takes --framework over package.json", async () => {
    app("react");
    expect(await theme("--framework", "vue")).toBe(0);
    expect(stdout()).toContain("Next (Vue)");
    expect(stdout()).toContain("@ui-organized/vue/styles.css");
  });

  it("warns when --framework names a library package.json doesn't list", async () => {
    app("svelte");
    expect(await theme("--framework", "react")).toBe(0);
    expect(stdout()).toContain(
      "! --framework react, but this project installs @ui-organized/svelte",
    );
    expect(stdout()).toContain("Next (React)");
  });

  it("lists the add-on packages' stylesheets it finds, after the library's and before the theme", async () => {
    app("vue", {
      deps: { "@ui-organized/vue-charts": "^6.4.0", "@ui-organized/vue-table": "^6.4.0" },
    });
    expect(await theme()).toBe(0);
    const text = stdout();
    expect(text).toMatch(/import '@ui-organized\/vue\/styles\.css' +\/\/ 2\. component styles/);
    expect(text).toMatch(
      /import '@ui-organized\/vue-table\/styles\.css' +\/\/ 3\. data table styles/,
    );
    expect(text).toMatch(/import '@ui-organized\/vue-charts\/styles\.css' +\/\/ 4\. chart styles/);
    expect(text).toMatch(/import '\.\/styles\/theme\.css' +\/\/ 5\. your theme, last so it wins/);
    expect(text).not.toContain("vue-blocks");
  });

  it("Angular CLI: moves an add-on sheet the app already lists ahead of the theme", async () => {
    app("angular", {
      deps: { "@angular/core": "^21.2.0", "@ui-organized/angular-charts": "^6.4.0" },
    });
    writeFileSync(
      join(root, "angular.json"),
      JSON.stringify({
        projects: {
          app: {
            architect: {
              build: {
                options: { styles: ["src/styles.css", "@ui-organized/angular-charts/styles.css"] },
              },
            },
          },
        },
      }),
    );
    expect(await theme()).toBe(0);
    expect(stdout()).toContain(
      [
        '        "@ui-organized/angular/overlay.css",',
        '        "@ui-organized/angular-charts/styles.css",',
        '        "src/styles/theme.css",',
        '        "src/styles.css"',
      ].join("\n"),
    );
  });

  it("refuses a --framework it doesn't know", async () => {
    expect(await theme("--framework", "solid")).toBe(2);
    expect(err.join("")).toContain('Unknown --framework "solid"');
  });

  it("leaves out installs for packages already installed", async () => {
    app("react", { deps: { "@ui-organized/tokens": "^3.5.0", "lucide-react": "^0.400.0" } });
    writePackage(join(root, "node_modules", "lucide-react"), { name: "lucide-react" });
    writePackage(join(root, "node_modules", "@ui-organized", "tokens"), {
      name: "@ui-organized/tokens",
    });
    expect(await theme()).toBe(0);
    expect(stdout()).toContain("import '@ui-organized/react/icons/lucide'");
    expect(stdout()).not.toContain("npm install");
  });

  // `create --theme --no-install` lists the icon set in package.json and stops.
  // That used to read as "lucide-react installed".
  it("says a listed but uninstalled icon set needs installing", async () => {
    app("react", { deps: { "lucide-react": "^0.400.0" } });
    writeFileSync(join(root, "src", "main.tsx"), "import '@ui-organized/react/icons/lucide'\n");
    expect(await theme()).toBe(0);
    const text = stdout();
    expect(text).not.toContain("lucide-react installed");
    expect(text).toMatch(
      /lucide-react is in package\.json and registered in src\/main\.tsx,\n\s+but not installed yet:\n\s+npm install\n/,
    );
  });
});

describe("uiorg theme findings", () => {
  it("marks unchecked coverage as a warning, never a tick", async () => {
    writePackage(root, { dependencies: { "@ui-organized/vue": "^6.1.0" } });
    expect(await theme("--check")).toBe(0);
    expect(stdout()).toContain("! Token coverage not checked");
    expect(stdout()).not.toContain("✓ Token coverage");
  });

  it("refuses a theme missing tokens, and writes nothing", async () => {
    app("vue", { contract: [...THEME_TOKENS, "--not-in-the-theme"] });
    expect(await theme()).toBe(1);
    expect(stdout()).toContain("✗ Not applied");
    expect(existsSync(join(root, "src", "styles", "theme.css"))).toBe(false);
  });

  // It used to print "✗ Not applied" and then apply.
  it("says it's applying anyway under --force, applies, and still exits 1", async () => {
    app("vue", { contract: [...THEME_TOKENS, "--not-in-the-theme"] });
    expect(await theme("--force")).toBe(1);
    expect(stdout()).toContain("! Applying anyway (--force)");
    expect(stdout()).not.toContain("Not applied");
    expect(existsSync(join(root, "src", "styles", "theme.css"))).toBe(true);
  });
});

describe("uiorg theme, the mode step", () => {
  /** The fixture bundle, unzipped, with its theme.css header saying `mode`. */
  function bundleWithMode(mode: string): string {
    const bundle = join(root, "bundle");
    mkdirSync(bundle);
    for (const entry of readZip(readFileSync(FIXTURE)))
      writeFileSync(join(bundle, entry.name), entry.data);
    const css = join(bundle, "theme.css");
    writeFileSync(
      css,
      readFileSync(css, "utf8").replace(/Default mode: \w+\./, `Default mode: ${mode}.`),
    );
    return bundle;
  }

  it("pins a dark theme dark", async () => {
    app("react");
    expect(await run(["theme", bundleWithMode("dark"), "--cwd", root, "--offline"])).toBe(0);
    const text = stdout();
    expect(text).toContain('<html lang="en" data-theme="dark">');
    expect(text).toContain("document.documentElement.setAttribute('data-theme', 'light')");
  });

  it("leaves a theme that follows the system setting unpinned", async () => {
    app("svelte");
    const bundle = bundleWithMode("system (follows prefers-color-scheme)");
    expect(await run(["theme", bundle, "--cwd", root, "--offline"])).toBe(0);
    const text = stdout();
    expect(text).toContain("Leave data-theme off your page's root element (index.html)");
    expect(text).not.toContain('data-theme="light"');
  });
});

// A `theme merge --out ./merged-theme` folder at the root used to win as the
// shallowest theme.css: the new theme went there, and the stylesheet the app
// loads was then flagged as "another stylesheet" overriding it.
describe("uiorg theme, which theme.css", () => {
  const OLD = ":root { --old: 1; }\n";
  function twoThemes(): void {
    app("vue");
    mkdirSync(join(root, "merged-theme"), { recursive: true });
    writeFileSync(join(root, "merged-theme", "theme.css"), OLD);
    mkdirSync(join(root, "src", "styles"), { recursive: true });
    writeFileSync(join(root, "src", "styles", "theme.css"), OLD);
  }

  it("writes into the one the app imports", async () => {
    twoThemes();
    writeFileSync(join(root, "src", "main.ts"), 'import "./styles/theme.css";\n');
    expect(await theme()).toBe(0);
    expect(readFileSync(join(root, "src", "styles", "theme.css"), "utf8")).not.toBe(OLD);
    expect(readFileSync(join(root, "merged-theme", "theme.css"), "utf8")).toBe(OLD);
  });

  it("follows angular.json's styles", async () => {
    twoThemes();
    writeFileSync(
      join(root, "angular.json"),
      JSON.stringify({
        projects: {
          app: { architect: { build: { options: { styles: ["src/styles/theme.css"] } } } },
        },
      }),
    );
    expect(await theme()).toBe(0);
    expect(readFileSync(join(root, "src", "styles", "theme.css"), "utf8")).not.toBe(OLD);
    expect(readFileSync(join(root, "merged-theme", "theme.css"), "utf8")).toBe(OLD);
  });

  it("matches an aliased import by its path", async () => {
    twoThemes();
    writeFileSync(join(root, "src", "App.vue"), '<style>@import "@/styles/theme.css";</style>\n');
    expect(await theme()).toBe(0);
    expect(readFileSync(join(root, "src", "styles", "theme.css"), "utf8")).not.toBe(OLD);
  });

  it("stops and asks for --out when nothing settles it, and writes nothing", async () => {
    twoThemes();
    expect(await theme()).toBe(2);
    expect(err.join("")).toContain("2 theme.css files");
    expect(err.join("")).toContain("merged-theme/theme.css");
    expect(err.join("")).toContain("--out");
    expect(readFileSync(join(root, "src", "styles", "theme.css"), "utf8")).toBe(OLD);
    expect(readFileSync(join(root, "merged-theme", "theme.css"), "utf8")).toBe(OLD);
  });

  it("takes --out when it's given", async () => {
    twoThemes();
    expect(await theme("--out", "src/styles")).toBe(0);
    expect(readFileSync(join(root, "src", "styles", "theme.css"), "utf8")).not.toBe(OLD);
  });
});
