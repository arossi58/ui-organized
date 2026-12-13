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
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readManifest, renderTemplate, stripBlocks, TemplateError } from "../src/template.js";

const KNOWN = new Set(["table", "charts"]);
const strip = (source: string, keep: string[] = []) =>
  stripBlocks(source, new Set(keep), KNOWN, "test");

describe("stripBlocks", () => {
  const ts = `import a from "a";
// uiorg:with table
import table from "table";
// uiorg:end
import b from "b";
`;

  it("keeps an asked-for block and drops its markers", () => {
    expect(strip(ts, ["table"])).toBe(`import a from "a";
import table from "table";
import b from "b";
`);
  });

  it("drops a block nobody asked for", () => {
    expect(strip(ts)).toBe(`import a from "a";
import b from "b";
`);
  });

  it("reads every comment syntax", () => {
    const source = [
      "<main>",
      "  {/* uiorg:with table */}",
      "  <Table />",
      "  {/* uiorg:end */}",
      "  <!-- uiorg:with table -->",
      "  <table-demo></table-demo>",
      "  <!-- uiorg:end -->",
      "  /* uiorg:with table */",
      "  .table {}",
      "  /* uiorg:end */",
      "</main>",
    ].join("\n");
    expect(strip(source)).toBe("<main>\n</main>");
    expect(strip(source, ["table"])).toBe(
      "<main>\n  <Table />\n  <table-demo></table-demo>\n  .table {}\n</main>",
    );
  });

  it("keeps a block that names several extras when any is asked for", () => {
    const source = "// uiorg:with table, charts\nshared\n// uiorg:end\n";
    expect(strip(source, ["charts"])).toBe("shared\n");
    expect(strip(source)).toBe("");
  });

  it("drops a block inside a dropped block, and keeps nothing of it", () => {
    const source = [
      "// uiorg:with charts",
      "outer",
      "// uiorg:with table",
      "inner",
      "// uiorg:end",
      "// uiorg:end",
      "after",
    ].join("\n");
    expect(strip(source, ["table"])).toBe("after");
    expect(strip(source, ["table", "charts"])).toBe("outer\ninner\nafter");
  });

  it("leaves one blank line where a dropped block sat between two", () => {
    const source = "a\n\n// uiorg:with table\nt\n// uiorg:end\n\nb\n";
    expect(strip(source)).toBe("a\n\nb\n");
  });

  it("takes the blank line before a dropped block that ends its parent", () => {
    const source =
      "<main>\n  <Card />\n\n  {/* uiorg:with charts */}\n  <Charts />\n  {/* uiorg:end */}\n</main>\n";
    expect(strip(source)).toBe("<main>\n  <Card />\n</main>\n");
  });

  it("refuses an extra template.json doesn't declare", () => {
    expect(() => strip("// uiorg:with tabel\nx\n// uiorg:end\n")).toThrow(
      /test:1: uiorg:with names "tabel"/,
    );
  });

  it("refuses unbalanced and inline markers", () => {
    expect(() => strip("// uiorg:with table\nx\n")).toThrow(/test:1: uiorg:with is never closed/);
    expect(() => strip("x\n// uiorg:end\n")).toThrow(/test:2: uiorg:end without a uiorg:with/);
    expect(() => strip("x // uiorg:with table\n")).toThrow(/alone on its line/);
  });
});

describe("renderTemplate", () => {
  let root: string;
  let template: string;
  let dest: string;

  const write = (rel: string, text: string) => {
    const path = join(template, rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  const read = (rel: string) => readFileSync(join(dest, rel), "utf8");

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "uiorg-template-"));
    template = join(root, "template");
    dest = join(root, "out");
    write(
      "template.json",
      JSON.stringify({
        framework: "angular",
        extras: {
          table: {
            description: "A data table",
            dependencies: ["@ui-organized/angular-table"],
            files: ["src/app/extras/table"],
            angular: { styles: ["@ui-organized/angular-table/styles.css"] },
          },
          charts: {
            description: "Charts",
            dependencies: ["@ui-organized/angular-charts"],
            files: ["src/app/extras/charts.ts"],
            angular: {
              styles: ["@ui-organized/angular-charts/styles.css"],
              allowedCommonJsDependencies: ["striptags"],
            },
          },
        },
      }),
    );
    write(
      "package.json",
      `${JSON.stringify(
        {
          name: "@ui-organized/template-angular",
          private: true,
          dependencies: {
            "@ui-organized/angular": "workspace:*",
            "@ui-organized/angular-table": "workspace:*",
            "@ui-organized/angular-charts": "workspace:*",
            rxjs: "~7.8.0",
          },
          devDependencies: { "@ui-organized/cli": "workspace:*" },
        },
        null,
        2,
      )}\n`,
    );
    write(
      "angular.json",
      `${JSON.stringify(
        {
          projects: {
            app: {
              architect: {
                build: {
                  options: {
                    styles: [
                      "@ui-organized/angular/styles.css",
                      "@ui-organized/angular-table/styles.css",
                      "@ui-organized/angular-charts/styles.css",
                      "src/theme/theme.css",
                    ],
                    allowedCommonJsDependencies: ["striptags"],
                  },
                },
              },
            },
          },
        },
        null,
        2,
      )}\n`,
    );
    write("_gitignore", "node_modules\n");
    write("CHANGELOG.md", "# changes\n");
    write("src/app/app.ts", "imports: [\n  A,\n  // uiorg:with table\n  T,\n  // uiorg:end\n]\n");
    write("src/app/extras/table/table.ts", "export class T {}\n");
    write("src/app/extras/charts.ts", "export class C {}\n");
    write("src/favicon.ico", "\u0000binary // uiorg:with nope");
    write("node_modules/x/index.js", "nope\n");
    write("dist/out.js", "nope\n");
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("renders the minimal project: no extras, their files, packages or angular.json entries", () => {
    const files = renderTemplate(template, dest, { name: "my-app" });
    expect(files).toEqual([
      ".gitignore",
      "angular.json",
      "package.json",
      "src/app/app.ts",
      "src/favicon.ico",
    ]);
    expect(read("src/app/app.ts")).toBe("imports: [\n  A,\n]\n");
    const pkg = JSON.parse(read("package.json"));
    expect(pkg.name).toBe("my-app");
    expect(Object.keys(pkg.dependencies)).toEqual(["@ui-organized/angular", "rxjs"]);
    // Renamed the way `ng new my-app` names it, so `ng build` writes dist/my-app/.
    const { projects } = JSON.parse(read("angular.json"));
    expect(Object.keys(projects)).toEqual(["my-app"]);
    const options = projects["my-app"].architect.build.options;
    expect(options.styles).toEqual(["@ui-organized/angular/styles.css", "src/theme/theme.css"]);
    expect(options.allowedCommonJsDependencies).toBeUndefined();
    // Copied byte for byte: not text, so never read for markers.
    expect(read("src/favicon.ico")).toContain("uiorg:with nope");
  });

  it("keeps what --with asks for", () => {
    renderTemplate(template, dest, { with: ["charts"] });
    expect(existsSync(join(dest, "src/app/extras/charts.ts"))).toBe(true);
    expect(existsSync(join(dest, "src/app/extras/table"))).toBe(false);
    const pkg = JSON.parse(read("package.json"));
    expect(pkg.name).toBe("@ui-organized/template-angular");
    expect(pkg.dependencies["@ui-organized/angular-charts"]).toBe("workspace:*");
    const options = JSON.parse(read("angular.json")).projects.app.architect.build.options;
    expect(options.styles).toContain("@ui-organized/angular-charts/styles.css");
    expect(options.allowedCommonJsDependencies).toEqual(["striptags"]);
  });

  it("swaps workspace: for the versions it is given", () => {
    renderTemplate(template, dest, {
      versions: { "@ui-organized/angular": "^6.3.0", "@ui-organized/cli": "^0.7.0" },
    });
    const pkg = JSON.parse(read("package.json"));
    expect(pkg.dependencies["@ui-organized/angular"]).toBe("^6.3.0");
    expect(pkg.devDependencies["@ui-organized/cli"]).toBe("^0.7.0");
  });

  it("refuses an extra the template doesn't have", () => {
    expect(() => renderTemplate(template, dest, { with: ["blocks"] })).toThrow(
      'The angular starter has no "blocks" extra (it has: table, charts)',
    );
  });

  it("never writes into a folder that has files", () => {
    mkdirSync(dest);
    writeFileSync(join(dest, "keep.txt"), "mine");
    expect(() => renderTemplate(template, dest)).toThrow(TemplateError);
    expect(readFileSync(join(dest, "keep.txt"), "utf8")).toBe("mine");
  });
});

/**
 * The real starters, every framework with every choice of extras: what
 * `uiorg create` can write. An extra left out must leave nothing behind that
 * still reaches for it, or the project fails to build on first install. The
 * starter smoke gate builds the two ends (all and none); this covers the rest.
 */
describe("the starters in templates/", () => {
  const TEMPLATES = join(import.meta.dirname, "..", "..", "..", "templates");
  const CHOICES = [[], ["table"], ["charts"], ["table", "charts"]];
  let out: string;

  beforeEach(() => {
    out = mkdtempSync(join(tmpdir(), "uiorg-starter-"));
  });
  afterEach(() => rmSync(out, { recursive: true, force: true }));

  const walkText = (dir: string, rel = ""): [string, string][] =>
    readdirSync(join(dir, rel), { withFileTypes: true }).flatMap((entry) => {
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return walkText(dir, path);
      return [[path, readFileSync(join(dir, path), "utf8")] as [string, string]];
    });

  for (const framework of ["react", "svelte", "vue", "angular"]) {
    for (const extras of CHOICES) {
      it(`${framework} with ${extras.join(" and ") || "no extras"}`, () => {
        const template = join(TEMPLATES, framework);
        const manifest = readManifest(template);
        const dest = join(out, "app");
        renderTemplate(template, dest, { with: extras, name: "my-app" });
        const files = walkText(dest);

        expect(files.map(([path]) => path)).toContain(".gitignore");
        expect(files.map(([path]) => path)).not.toContain("template.json");
        for (const [path, text] of files) {
          expect(text, `${path} keeps a marker`).not.toMatch(/uiorg:(with|end)\b/);
        }

        for (const [name, extra] of Object.entries(manifest.extras)) {
          if (extras.includes(name)) continue;
          for (const pkg of extra.dependencies ?? []) {
            const users = files.filter(([, text]) => text.includes(pkg)).map(([path]) => path);
            expect(users, `${pkg} is still named after leaving out ${name}`).toEqual([]);
          }
          for (const file of extra.files ?? []) {
            const stem = file
              .split("/")
              .pop()!
              .replace(/\.\w+$/, "");
            expect(existsSync(join(dest, file))).toBe(false);
            const users = files.filter(([, text]) => text.includes(stem)).map(([path]) => path);
            expect(users, `${stem} is still referenced after leaving out ${name}`).toEqual([]);
          }
        }
        expect(JSON.parse(readFileSync(join(dest, "package.json"), "utf8")).name).toBe("my-app");
      });
    }
  }
});
