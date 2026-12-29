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
import { basename, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { packageManager, packageName, parseCreateArgs } from "../src/create.js";
import { run } from "../src/index.js";

/**
 * `uiorg create`, run the way the published CLI runs it: from a templates
 * folder with a versions.json beside the starters. Here that folder is a copy
 * of the repo's `templates/`, so these test the starters as they are.
 */

const REPO_TEMPLATES = join(import.meta.dirname, "..", "..", "..", "templates");
const TEAL = join(import.meta.dirname, "fixtures", "kitchen-sink-teal-theme.zip");
const SKIP = new Set(["node_modules", "dist", ".angular", ".turbo", ".variants"]);

let root: string;
let templates: string;
let out: string[];
let err: string[];

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "uiorg-create-"));
  templates = join(root, "templates");
  cpSync(REPO_TEMPLATES, templates, {
    recursive: true,
    filter: (path) => !SKIP.has(basename(path)),
  });
  writeFileSync(
    join(templates, "versions.json"),
    JSON.stringify({
      "@ui-organized/react": "^6.3.0",
      "@ui-organized/react-table": "^6.3.0",
      "@ui-organized/react-charts": "^6.3.0",
      "@ui-organized/react-blocks": "^6.4.0",
      "@ui-organized/svelte": "^6.3.0",
      "@ui-organized/svelte-blocks": "^6.4.0",
      "@ui-organized/vue": "^6.3.0",
      "@ui-organized/vue-blocks": "^6.4.0",
      "@ui-organized/angular": "^6.3.0",
      "@ui-organized/angular-table": "^6.3.0",
      "@ui-organized/angular-charts": "^6.3.0",
      "@ui-organized/angular-blocks": "^6.4.0",
      "@ui-organized/tokens": "^3.6.0",
      "@ui-organized/cli": "^0.7.0",
    }),
  );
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

/** `uiorg create`, from the copied templates, never installing. */
const create = (...args: string[]) => {
  vi.stubEnv("UIORG_TEMPLATES", templates);
  // The next steps name the package manager that ran create. Under `pnpm
  // quality:unit` that is pnpm, so pin npm, which these tests expect.
  vi.stubEnv("npm_config_user_agent", "npm/10.9.0 node/v20.19.0 darwin arm64");
  return run(["create", ...args, "--no-install"]);
};
const read = (dir: string, rel: string) => readFileSync(join(dir, rel), "utf8");

describe("parseCreateArgs", () => {
  it("reads the folder and every option", () => {
    expect(
      parseCreateArgs(["app", "--framework", "vue", "--with", "table, charts", "--agents", "-y"]),
    ).toMatchObject({
      dir: "app",
      framework: "vue",
      with: ["table", "charts"],
      agents: true,
      yes: true,
      install: true,
    });
  });

  it("refuses a framework with no starter, an unknown option, and two folders", () => {
    expect(() => parseCreateArgs(["--framework", "solid"])).toThrow(/no solid starter/);
    expect(() => parseCreateArgs(["--template", "x"])).toThrow(/Unknown option "--template"/);
    expect(() => parseCreateArgs(["a", "b"])).toThrow(/One folder at a time/);
  });
});

describe("helpers", () => {
  it("names the package after the folder, as npm allows", () => {
    expect(packageName("/tmp/My Cool App!")).toBe("my-cool-app");
    expect(packageName("/tmp/.hidden")).toBe("hidden");
  });

  it("installs with whichever package manager ran it", () => {
    expect(packageManager("pnpm/9.0.0 npm/? node/v20.11.0 darwin arm64")).toBe("pnpm");
    expect(packageManager("yarn/1.22.19 npm/? node/v20")).toBe("yarn");
    expect(packageManager("bun/1.1.0")).toBe("bun");
    expect(packageManager("npm/10.2.4 node/v20")).toBe("npm");
    expect(packageManager("")).toBe("npm");
  });
});

describe("uiorg create", () => {
  it("writes a React app with the table, pinned to published versions", async () => {
    const dir = join(root, "My App");
    expect(await create(dir, "--framework", "react", "--with", "table")).toBe(0);

    const pkg = JSON.parse(read(dir, "package.json"));
    expect(pkg.name).toBe("my-app");
    expect(pkg.dependencies["@ui-organized/react"]).toBe("^6.3.0");
    expect(pkg.dependencies["@ui-organized/react-table"]).toBe("^6.3.0");
    expect(pkg.dependencies["@ui-organized/react-charts"]).toBeUndefined();
    expect(pkg.devDependencies["@ui-organized/cli"]).toBe("^0.7.0");
    expect(JSON.stringify(pkg)).not.toContain("workspace:");

    expect(existsSync(join(dir, ".gitignore"))).toBe(true);
    expect(existsSync(join(dir, "template.json"))).toBe(false);
    expect(existsSync(join(dir, "src/extras/TableDemo.tsx"))).toBe(true);
    expect(existsSync(join(dir, "src/extras/ChartsDemo.tsx"))).toBe(false);
    expect(read(dir, "src/theme/theme.css")).toContain("My Theme");

    const said = out.join("");
    expect(said).toContain("A React app in");
    expect(said).toContain("with table");
    expect(said).toMatch(/npm install\n\s+npm run dev/);
  });

  // The blocks' stylesheet goes after the library's and before the theme, so
  // the theme still wins; each starter states that order in its own way.
  const BLOCKS = {
    react: { demo: "src/extras/BlocksDemo.tsx", entry: "src/main.tsx", app: "src/App.tsx" },
    svelte: { demo: "src/extras/BlocksDemo.svelte", entry: "src/main.ts", app: "src/App.svelte" },
    vue: { demo: "src/extras/BlocksDemo.vue", entry: "src/main.ts", app: "src/App.vue" },
    angular: { demo: "src/app/extras/blocks-demo.ts", entry: null, app: "src/app/app.html" },
  } as const;

  for (const [framework, files] of Object.entries(BLOCKS)) {
    it(`adds the blocks to a ${framework} app, and nothing else`, async () => {
      const dir = join(root, `${framework}-blocks`);
      expect(await create(dir, "--framework", framework, "--with", "blocks")).toBe(0);

      const pkg = JSON.parse(read(dir, "package.json"));
      expect(pkg.dependencies[`@ui-organized/${framework}-blocks`]).toBe("^6.4.0");
      expect(pkg.dependencies[`@ui-organized/${framework}-table`]).toBeUndefined();
      expect(pkg.dependencies[`@ui-organized/${framework}-charts`]).toBeUndefined();
      expect(existsSync(join(dir, files.demo))).toBe(true);
      expect(read(dir, files.app)).toMatch(/BlocksDemo|app-blocks-demo/);
      expect(read(dir, "README.md")).toContain("## Blocks");

      const sheet =
        framework === "react"
          ? "@ui-organized/react-blocks/styles"
          : `@ui-organized/${framework}-blocks/styles.css`;
      let at: number[];
      if (files.entry) {
        const entry = read(dir, files.entry);
        at = [`@ui-organized/${framework}/styles`, sheet, "./theme/theme.css"].map((s) =>
          entry.indexOf(s),
        );
        expect(entry).not.toContain("-charts");
      } else {
        const workspace = JSON.parse(read(dir, "angular.json"));
        const styles: string[] = Object.values<{
          architect: { build: { options: { styles: string[] } } };
        }>(workspace.projects)[0]!.architect.build.options.styles;
        at = ["@ui-organized/angular/styles.css", sheet, "src/theme/theme.css"].map((s) =>
          styles.indexOf(s),
        );
        expect(styles.some((s) => s.includes("-table") || s.includes("-charts"))).toBe(false);
      }
      expect(at.every((i) => i >= 0)).toBe(true);
      expect(at[0]! < at[1]! && at[1]! < at[2]!).toBe(true);
    });
  }

  it("names Angular's project after the app, as ng new does", async () => {
    const dir = join(root, "shop");
    expect(await create(dir, "--framework", "angular")).toBe(0);
    const workspace = JSON.parse(read(dir, "angular.json"));
    expect(Object.keys(workspace.projects)).toEqual(["shop"]);
    const serve = workspace.projects.shop.architect.serve.configurations;
    expect(serve.production.buildTarget).toBe("shop:build:production");
    const styles: string[] = workspace.projects.shop.architect.build.options.styles;
    expect(styles.some((sheet) => sheet.includes("-table") || sheet.includes("-charts"))).toBe(
      false,
    );
    expect(out.join("")).toContain("npm start");
  });

  it("applies --theme to the new app, fonts and all", async () => {
    const dir = join(root, "teal");
    expect(await create(dir, "--framework", "react", "--theme", TEAL, "--offline")).toBe(0);
    expect(read(dir, "src/theme/theme.css")).toContain("Kitchen Sink Teal");
    expect(read(dir, "index.html")).toContain("family=Oswald");
    // --no-install: the icon set is in package.json, not node_modules.
    expect(out.join("")).not.toContain("lucide-react installed");
    expect(out.join("")).toContain("lucide-react is in package.json");
    expect(out.join("")).toContain("but not installed yet");
  });

  for (const framework of ["react", "svelte", "vue", "angular"]) {
    it(`starts a ${framework} app on a pre-made theme`, async () => {
      const dir = join(root, `${framework}-soft`);
      expect(await create(dir, "--framework", framework, "--theme", "soft", "--offline")).toBe(0);
      const themes = join(import.meta.dirname, "..", "themes", "soft");
      for (const file of ["theme.css", "theme.json", "fonts.ts", "icons.ts", "README.md"]) {
        expect(read(dir, `src/theme/${file}`), file).toBe(read(themes, file));
      }
      const page = framework === "angular" ? "src/index.html" : "index.html";
      expect(read(dir, page)).toContain("family=Nunito");
      expect(out.join("")).toContain("Applying the Soft theme");
    });
  }

  it("leaves the starter's own theme for --theme default", async () => {
    const dir = join(root, "plain");
    expect(await create(dir, "--framework", "react", "--theme", "default")).toBe(0);
    expect(read(dir, "src/theme/theme.css")).toBe(
      read(join(REPO_TEMPLATES, "react"), "src/theme/theme.css"),
    );
    expect(out.join("")).not.toContain("Applying");
  });

  it("warns when --theme has no chart colours and the app has charts", async () => {
    const dir = join(root, "charts");
    expect(
      await create(dir, "--framework", "react", "--with", "charts", "--theme", TEAL, "--offline"),
    ).toBe(0);
    expect(out.join("")).toContain("! Theme has no chart colours");
    expect(out.join("")).toContain("Re-export the theme from the 6.4 Theme Builder");
  });

  it("writes into a folder that holds only .git", async () => {
    const dir = join(root, "repo");
    mkdirSync(join(dir, ".git"), { recursive: true });
    expect(await create(dir, "--framework", "svelte")).toBe(0);
    expect(existsSync(join(dir, "src/App.svelte"))).toBe(true);
  });

  it("never writes into a folder with files in it", async () => {
    const dir = join(root, "busy");
    mkdirSync(dir);
    writeFileSync(join(dir, "notes.txt"), "mine");
    expect(await create(dir, "--framework", "vue")).toBe(1);
    expect(err.join("")).toContain("isn't empty");
    expect(existsSync(join(dir, "package.json"))).toBe(false);
  });

  it("names the extras a starter has when asked for one it doesn't", async () => {
    expect(await create(join(root, "x"), "--framework", "react", "--with", "maps")).toBe(1);
    expect(err.join("")).toContain('no "maps" extra (it has: table, charts, blocks)');
  });

  it("asks which library off a terminal, rather than guessing", async () => {
    expect(await create(join(root, "x"))).toBe(2);
    expect(err.join("")).toContain("Pass --framework react|svelte|vue|angular");
    // The one line, not buried under the whole help screen.
    expect(err.join("")).not.toContain("Options");
    expect(err.join("")).toContain("uiorg --help");
  });

  it("checks --theme before writing anything", async () => {
    const dir = join(root, "nope");
    expect(await create(dir, "--framework", "vue", "--theme", join(root, "nope.zip"))).toBe(1);
    expect(err.join("")).toContain("Nothing was written");
    expect(existsSync(dir)).toBe(false);
  });
});
