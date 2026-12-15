import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { declaredTokens, loadBundle } from "../src/bundle.js";
import { run } from "../src/index.js";
import { HEAD_END, HEAD_START, setHtmlAttributes, writeRegion } from "../src/page.js";
import { readZip } from "../src/zip.js";

/**
 * `uiorg theme sync`, and `uiorg theme` in a project shaped like a starter:
 * the whole bundle in src/theme/, the entry already importing it, and a page
 * whose head carries the uiorg:head markers. Pasting a theme there, or
 * applying one, should need nothing else.
 */

const FIXTURES = join(import.meta.dirname, "fixtures");
const TEAL = join(FIXTURES, "kitchen-sink-teal-theme.zip");
const MULTI = join(FIXTURES, "multi-mode-theme.zip");
const TEAL_TOKENS = [...declaredTokens(loadBundle(TEAL).files.get("theme.css")!)];

const PAGE = `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
    <meta charset="UTF-8" />
    ${HEAD_START}
    ${HEAD_END}
    <title>My app</title>
  </head>
  <body><div id="root"></div></body>
</html>
`;

const ENTRY = `import '@ui-organized/tokens/variables.css'  // 1. token baseline
import '@ui-organized/react/styles'          // 2. component styles
import './theme/theme.css'                  // 3. your theme, last so it wins
import './index.css'                         // 4. your own layout

import '@ui-organized/react/icons/lucide'    // registers your icon set
import { IconProvider } from '@ui-organized/react'
import { iconConfig } from './theme/icons'
`;

let root: string;
let out: string[];
let err: string[];

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "uiorg-sync-"));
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

const strip = (s: string): string => s.replace(/\u001b\[\d+m/g, "");
const stdout = (): string => strip(out.join(""));
const stderr = (): string => strip(err.join(""));
const page = (): string => readFileSync(join(root, "index.html"), "utf8");

function write(path: string, content: string): void {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), content);
}

function unzipInto(zip: string, dir: string): void {
  mkdirSync(join(root, dir), { recursive: true });
  for (const entry of readZip(readFileSync(zip)))
    writeFileSync(join(root, dir, entry.name), entry.data);
}

/** A React starter: installed, with core's contract, the theme in src/theme/. */
function starter({
  contract = TEAL_TOKENS,
  theme = TEAL,
}: { contract?: string[]; theme?: string } = {}): void {
  write(
    "package.json",
    JSON.stringify({
      dependencies: {
        "@ui-organized/react": "^6.1.0",
        "@ui-organized/tokens": "^6.1.0",
        "lucide-react": "^0.400.0",
      },
    }),
  );
  write(
    "node_modules/@ui-organized/react/package.json",
    JSON.stringify({ name: "@ui-organized/react", version: "6.1.0" }),
  );
  write(
    "node_modules/@ui-organized/core/package.json",
    JSON.stringify({ name: "@ui-organized/core", version: "6.1.0" }),
  );
  write(
    "node_modules/@ui-organized/core/token-contract.json",
    JSON.stringify({ tokens: contract }),
  );
  write("node_modules/lucide-react/package.json", JSON.stringify({ name: "lucide-react" }));
  write("index.html", PAGE);
  write("src/main.tsx", ENTRY);
  write("src/index.css", "body { margin: 0; }\n");
  unzipInto(theme, "src/theme");
}

const sync = (...args: string[]) => run(["theme", "sync", "--cwd", root, ...args]);

describe("page markers", () => {
  it("rewrites only what's between the markers, at the marker's indent", () => {
    const html = writeRegion(PAGE, ["<link a>", "<link b>"]);
    expect(html).toContain(`    ${HEAD_START}\n    <link a>\n    <link b>\n    ${HEAD_END}`);
    expect(html).toContain('<meta charset="UTF-8" />');
    expect(writeRegion(html, ["<link a>", "<link b>"])).toBe(html);
  });

  it("sets and removes <html> attributes, leaving lang alone, the same way twice", () => {
    const once = setHtmlAttributes(PAGE, [
      ["data-brand", "teal"],
      ["data-theme", "light"],
    ]);
    expect(once).toContain('<html lang="en" data-brand="teal" data-theme="light">');
    expect(
      setHtmlAttributes(once, [
        ["data-brand", "teal"],
        ["data-theme", "light"],
      ]),
    ).toBe(once);
    expect(setHtmlAttributes(once, [], ["data-theme", "data-brand"])).toContain('<html lang="en">');
  });
});

describe("uiorg theme sync", () => {
  it("writes the theme's font links and pins its default mode", async () => {
    starter();
    expect(await sync()).toBe(0);
    const html = page();
    expect(html).toContain('<html lang="en" data-theme="light">');
    expect(html).toContain('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
    expect(html).toContain("family=Oswald:wght@400;500;600;700");
    expect(html).toContain("family=Inter:wght@400;500;600;700");
    expect(html).toContain(
      "from src/theme/, with data-theme on <html>: change the theme, not these lines.",
    );
    expect(stdout()).toContain("✓ uiorg: wrote index.html's font links and mode from src/theme/");
  });

  it("is a no-op the second time, and says so", async () => {
    starter();
    await sync();
    const first = page();
    out.length = 0;
    expect(await sync()).toBe(0);
    expect(page()).toBe(first);
    expect(stdout()).toContain("index.html is in step with src/theme/");
  });

  it("--check reports a stale page without writing it", async () => {
    starter();
    expect(await sync("--check")).toBe(1);
    expect(page()).toBe(PAGE);
    expect(stdout()).toContain("index.html is out of step with src/theme/");
  });

  it("follows a theme pasted over the old one: new fonts, its mode groups pinned", async () => {
    starter();
    await sync();
    unzipInto(MULTI, "src/theme");
    expect(await sync()).toBe(0);
    const html = page();
    expect(html).toContain('<html lang="en" data-brand="teal" data-theme="light">');
    expect(html).toContain("family=Fraunces");
  });

  it("drops the mode attributes the last theme set and this one doesn't", async () => {
    starter();
    unzipInto(MULTI, "src/theme");
    await sync();
    expect(page()).toContain('<html lang="en" data-brand="teal" data-theme="light">');
    rmSync(join(root, "src", "theme"), { recursive: true });
    unzipInto(TEAL, "src/theme");
    expect(await sync("--check")).toBe(1);
    expect(await sync()).toBe(0);
    expect(page()).toContain('<html lang="en" data-theme="light">');
    out.length = 0;
    expect(await sync("--check")).toBe(0);
  });

  it("leaves an <html> data attribute of the project's own alone", async () => {
    starter();
    writeFileSync(
      join(root, "index.html"),
      PAGE.replace('data-theme="dark"', 'data-app="x" data-theme="dark"'),
    );
    unzipInto(MULTI, "src/theme");
    await sync();
    rmSync(join(root, "src", "theme"), { recursive: true });
    unzipInto(TEAL, "src/theme");
    await sync();
    expect(page()).toContain('<html lang="en" data-app="x" data-theme="light">');
  });

  it("leaves data-theme off for a theme that follows the system setting", async () => {
    starter();
    const css = join(root, "src", "theme", "theme.css");
    writeFileSync(
      css,
      readFileSync(css, "utf8").replace("Default mode: light.", "Default mode: system."),
    );
    expect(await sync()).toBe(0);
    expect(page()).toContain('<html lang="en">');
  });

  it("stops on a theme that leaves out tokens the components read, and writes nothing", async () => {
    starter({ contract: [...TEAL_TOKENS, "--color-made-up-token"] });
    expect(await sync()).toBe(1);
    expect(stdout()).toContain("--color-made-up-token");
    expect(stderr()).toContain("would leave the app rendering wrong");
    expect(page()).toBe(PAGE);
  });

  it("warns about a theme without chart colours in an app with charts, and still syncs", async () => {
    starter();
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    pkg.dependencies["@ui-organized/react-charts"] = "^6.4.0";
    write("package.json", JSON.stringify(pkg));
    expect(await sync()).toBe(0);
    expect(stdout()).toContain("! Theme has no chart colours");
    expect(stdout()).toContain("Re-export the theme from the 6.4 Theme Builder");
  });

  it("explains the markers when the page has none", async () => {
    starter();
    write("index.html", "<!doctype html><html><head></head></html>");
    expect(await sync()).toBe(1);
    expect(stderr()).toContain("index.html has no uiorg:head markers");
    expect(stderr()).toContain(HEAD_START);
  });
});

describe("uiorg theme, into a starter", () => {
  it("keeps the bundle together in src/theme/, writes the head, and has nothing left to print", async () => {
    starter();
    rmSync(join(root, "src", "theme", "theme.json"));
    expect(await run(["theme", TEAL, "--cwd", root, "--offline"])).toBe(0);
    const text = stdout();
    expect(text).toContain("~ index.html");
    expect(existsSync(join(root, "src", "theme", "icons.ts"))).toBe(true);
    expect(existsSync(join(root, "src", "theme", "theme.json"))).toBe(true);
    expect(existsSync(join(root, "src", "fonts.ts"))).toBe(false);
    expect(existsSync(join(root, "src", "icons.ts"))).toBe(false);
    expect(page()).toContain('data-theme="light"');

    expect(text).toContain("✓ Stylesheets imported in order, in src/main.tsx");
    expect(text).toContain("✓ Font links and the mode on <html>, in index.html");
    expect(text).toContain("✓ lucide-react installed, and registered in src/main.tsx");
    expect(text).toContain("✓ IconProvider reads src/theme/icons.ts, in src/main.tsx");
    expect(text).not.toContain("Next");
    expect(text).toContain("Nothing else to do");
  });

  it("asks for a dev server restart only when it wrote something", async () => {
    starter();
    expect(await run(["theme", TEAL, "--cwd", root, "--offline"])).toBe(0);
    expect(stdout()).toContain("restart your dev server");
    out.length = 0;
    expect(await run(["theme", TEAL, "--cwd", root, "--offline"])).toBe(0);
    expect(stdout()).toContain("Everything already up to date.");
    expect(stdout()).toContain("Nothing else to do.");
    expect(stdout()).not.toContain("restart");
  });

  it("still prints a step it can't confirm: the theme imported before the component styles", async () => {
    starter();
    write(
      "src/main.tsx",
      ENTRY.replace("import './theme/theme.css'", "").replace(
        "import '@ui-organized/tokens/variables.css'",
        "import './theme/theme.css'\nimport '@ui-organized/tokens/variables.css'",
      ),
    );
    expect(await run(["theme", TEAL, "--cwd", root, "--offline"])).toBe(0);
    const text = stdout();
    expect(text).not.toContain("Stylesheets imported in order");
    expect(text).toMatch(/1\. Import the stylesheets at your app entry/);
  });

  it("Angular CLI: the angular.json styles and the app config count as done", async () => {
    starter();
    write(
      "package.json",
      JSON.stringify({
        dependencies: {
          "@ui-organized/angular": "^6.1.0",
          "@angular/core": "^21.2.0",
          "@ng-icons/lucide": "^34.0.0",
        },
      }),
    );
    write(
      "node_modules/@ui-organized/angular/package.json",
      JSON.stringify({ name: "@ui-organized/angular", version: "6.1.0" }),
    );
    write(
      "node_modules/@ng-icons/lucide/package.json",
      JSON.stringify({ name: "@ng-icons/lucide" }),
    );
    write(
      "angular.json",
      JSON.stringify({
        projects: {
          app: {
            architect: {
              build: {
                options: {
                  styles: [
                    "@ui-organized/tokens/variables.css",
                    "@angular/cdk/overlay-prebuilt.css",
                    "@ui-organized/angular/styles.css",
                    "@ui-organized/angular/overlay.css",
                    "src/theme/theme.css",
                    "src/styles.css",
                  ],
                },
              },
            },
          },
        },
      }),
    );
    rmSync(join(root, "index.html"));
    write("src/index.html", PAGE);
    rmSync(join(root, "src", "main.tsx"));
    write("src/main.ts", "import '@ui-organized/angular/icons/lucide'\n");
    write(
      "src/app/app.config.ts",
      "import { provideIconConfig } from '@ui-organized/angular'\nimport { iconConfig } from '../theme/icons'\n",
    );

    expect(await run(["theme", TEAL, "--cwd", root, "--offline"])).toBe(0);
    const text = stdout();
    expect(text).toContain("✓ Stylesheets listed in order, in angular.json");
    expect(text).toContain("✓ Font links and the mode on <html>, in src/index.html");
    expect(text).toContain("✓ @ng-icons/lucide installed, and registered in src/main.ts");
    expect(text).toContain(
      "✓ provideIconConfig reads src/theme/icons.ts, in src/app/app.config.ts",
    );
    expect(text).toContain("Nothing else to do");
    expect(readFileSync(join(root, "src", "index.html"), "utf8")).toContain("family=Oswald");
  });
});
