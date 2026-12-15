/**
 * Get Started's snippets, against the example apps that build them.
 *
 * The page's promise is that its code is copy-paste correct, and the gates can
 * only keep that promise for code they run. `examples/svelte-table-smoke`,
 * `examples/vue-table-smoke` and `examples/angular-cli-smoke` are built and
 * rendered by `pnpm smoke` and type-checked by the lint gate, and their entry
 * files are these snippets copied in. This is what makes "copied in" stay true:
 * edit a snippet without its example, or the example without the page, and one
 * of these fails.
 *
 * Compared as code, not as text. Comments, indentation and column alignment are
 * dropped; everything else counts, so an import that moves, changes spelling or
 * gains a `.css` is a difference. The examples keep the docs' own quotes and
 * missing semicolons for the same reason, which is why prettier skips them.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SETUP } from "./getStartedSnippets";

type Framework = "react" | "svelte" | "vue" | "angular";

const read = (path: string) =>
  readFileSync(new URL(`../../../../../${path}`, import.meta.url), "utf8");

/** One entry per line of code: comments, blank lines and runs of spaces dropped. */
function code(source: string): string[] {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) =>
      line
        .replace(/(^|\s)\/\/.*$/, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean);
}

/** `lines` with `insert` after the one line equal to `anchor`. */
function after(lines: string[], anchor: string, insert: string[]): string[] {
  const at = lines.indexOf(anchor);
  expect(at, `no line \`${anchor}\` to insert after`).toBeGreaterThan(-1);
  expect(lines.lastIndexOf(anchor), `\`${anchor}\` appears twice`).toBe(at);
  return [...lines.slice(0, at + 1), ...insert, ...lines.slice(at + 1)];
}

/** The documented import line for a path the "why it sits there" table lists. */
function importOf(framework: Framework, matches: (path: string) => boolean) {
  const row = SETUP[framework].imports.find((r) => matches(r.path));
  expect(row, `${framework}'s import table has no such row`).toBeDefined();
  return `import '${row!.path}'`;
}

/**
 * Each entry file, as a reader who followed the page ends up with it: the entry
 * snippet, the data table's stylesheet after the component styles (where the
 * table step says to put it), and the icon registration below the icon-set
 * import (where "Set up icons" says to put it).
 */
function documentedEntry(framework: Framework): string[] {
  const setup = SETUP[framework];
  let lines = code(setup.entry);
  if (framework !== "angular") {
    lines = after(
      lines,
      importOf(framework, (path) => path.startsWith(`@ui-organized/${framework}/styles`)),
      code(setup.table.styles),
    );
  }
  return after(
    lines,
    importOf(framework, (path) => path.includes("/icons/")),
    code(setup.iconRegister),
  );
}

describe("the Svelte and Vue entries are the examples' main.ts", () => {
  it.each([
    ["svelte", "examples/svelte-table-smoke/src/main.ts"],
    ["vue", "examples/vue-table-smoke/src/main.ts"],
  ] as const)("%s", (framework, file) => {
    expect(code(read(file))).toEqual(documentedEntry(framework));
  });

  it.each(["svelte", "vue"] as const)(
    "%s's import table lists the entry's imports, in order",
    (framework) => {
      const sideEffects = code(SETUP[framework].entry)
        .map((line) => /^import '([^']+)'$/.exec(line)?.[1])
        .filter(Boolean);
      expect(sideEffects).toEqual(SETUP[framework].imports.map((row) => row.path));
    },
  );
});

describe("the Angular CLI path is examples/angular-cli-smoke", () => {
  const stylesConfig = SETUP.angular.stylesConfig!;
  const documentedStyles: string[] = JSON.parse(`{${stylesConfig.code}}`).styles;
  const tableSheet = /"([^"]+)"/.exec(SETUP.angular.table.styles)![1];

  it("angular.json lists the documented stylesheets, with the table's after overlay.css", () => {
    const workspace = JSON.parse(read("examples/angular-cli-smoke/angular.json"));
    const styles = Object.values<{
      architect: { build: { options: { styles: string[] } } };
    }>(workspace.projects)[0].architect.build.options.styles;

    // "after overlay.css" is the table step's own wording, so it is checked
    // against the array rather than assumed.
    expect(SETUP.angular.table.styles).toContain("after overlay.css");
    const overlay = documentedStyles.findIndex((path) => path.endsWith("/overlay.css"));
    expect(overlay).toBeGreaterThan(-1);

    expect(styles).toEqual([
      ...documentedStyles.slice(0, overlay + 1),
      tableSheet,
      ...documentedStyles.slice(overlay + 1),
    ]);
  });

  it("src/main.ts is the entry, with the icon registration", () => {
    expect(code(read("examples/angular-cli-smoke/src/main.ts"))).toEqual(
      documentedEntry("angular"),
    );
  });

  it("src/app/app.config.ts is the provideIconConfig step", () => {
    expect(code(read("examples/angular-cli-smoke/src/app/app.config.ts"))).toEqual(
      code(SETUP.angular.iconConfig),
    );
  });

  it("the import table lists angular.json's stylesheets, then the icon set", () => {
    expect(SETUP.angular.imports.map((row) => row.path)).toEqual([
      ...documentedStyles,
      "@ui-organized/angular/icons/lucide",
    ]);
  });
});

/**
 * The charts step, against `examples/*charts-smoke`: each imports (or, for
 * Angular, lists) the documented stylesheet straight after the component
 * library's, which is where the step says it goes, and depends on the package
 * the step installs. `pnpm smoke` builds all four.
 */
describe("the charts step is the chart smokes' setup", () => {
  const sheetOf = (snippet: string) => /['"]([^'"]+)['"]/.exec(snippet)![1];
  const importsOf = (source: string) =>
    [...source.matchAll(/^import\s+['"]([^'"]+)['"];?$/gm)].map((m) => m[1]);

  it.each([
    ["react", "examples/charts-smoke", "src/main.jsx", "@ui-organized/react/styles"],
    ["svelte", "examples/svelte-charts-smoke", "src/main.ts", "@ui-organized/svelte/styles.css"],
    ["vue", "examples/vue-charts-smoke", "src/main.ts", "@ui-organized/vue/styles.css"],
  ] as const)(
    "%s imports the charts' stylesheet after the component styles",
    (framework, dir, entry, componentSheet) => {
      const imports = importsOf(read(`${dir}/${entry}`));
      const at = imports.indexOf(componentSheet);
      expect(at).toBeGreaterThan(-1);
      expect(imports[at + 1]).toBe(sheetOf(SETUP[framework].charts.styles));
      const pkg = SETUP[framework].charts.install.replace("npm install ", "");
      expect(Object.keys(JSON.parse(read(`${dir}/package.json`)).dependencies)).toContain(pkg);
    },
  );

  it("angular.json lists the charts' stylesheet after the component styles, and allows striptags", () => {
    const workspace = JSON.parse(read("examples/angular-charts-smoke/angular.json"));
    const options = Object.values<{
      architect: {
        build: { options: { styles: string[]; allowedCommonJsDependencies?: string[] } };
      };
    }>(workspace.projects)[0].architect.build.options;
    const at = options.styles.indexOf("@ui-organized/angular/styles.css");
    expect(at).toBeGreaterThan(-1);
    expect(options.styles[at + 1]).toBe(sheetOf(SETUP.angular.charts.styles));
    expect(SETUP.angular.charts.note).toContain("allowedCommonJsDependencies");
    expect(options.allowedCommonJsDependencies).toEqual(["striptags"]);
  });
});

/**
 * The blocks step, against `examples/blocks-smoke` and
 * `examples/*-blocks-smoke`, as the charts step is against the chart smokes.
 * `pnpm smoke` builds all four.
 */
describe("the blocks step is the blocks smokes' setup", () => {
  const sheetOf = (snippet: string) => /['"]([^'"]+)['"]/.exec(snippet)![1];
  const importsOf = (source: string) =>
    [...source.matchAll(/^import\s+['"]([^'"]+)['"];?$/gm)].map((m) => m[1]);

  it.each([
    ["react", "examples/blocks-smoke", "src/main.jsx", "@ui-organized/react/styles"],
    ["svelte", "examples/svelte-blocks-smoke", "src/main.ts", "@ui-organized/svelte/styles.css"],
    ["vue", "examples/vue-blocks-smoke", "src/main.ts", "@ui-organized/vue/styles.css"],
  ] as const)(
    "%s imports the blocks' stylesheet after the component styles",
    (framework, dir, entry, componentSheet) => {
      const imports = importsOf(read(`${dir}/${entry}`));
      const at = imports.indexOf(componentSheet);
      expect(at).toBeGreaterThan(-1);
      expect(imports[at + 1]).toBe(sheetOf(SETUP[framework].blocks.styles));
      const pkg = SETUP[framework].blocks.install.replace("npm install ", "");
      expect(Object.keys(JSON.parse(read(`${dir}/package.json`)).dependencies)).toContain(pkg);
    },
  );

  it("angular.json lists the blocks' stylesheet after the component styles", () => {
    const dir = "examples/angular-blocks-smoke";
    const workspace = JSON.parse(read(`${dir}/angular.json`));
    const options = Object.values<{
      architect: { build: { options: { styles: string[] } } };
    }>(workspace.projects)[0].architect.build.options;
    const at = options.styles.indexOf("@ui-organized/angular/styles.css");
    expect(at).toBeGreaterThan(-1);
    expect(options.styles[at + 1]).toBe(sheetOf(SETUP.angular.blocks.styles));
    const pkg = SETUP.angular.blocks.install.replace("npm install ", "");
    expect(Object.keys(JSON.parse(read(`${dir}/package.json`)).dependencies)).toContain(pkg);
  });
});

/**
 * The starters `uiorg create` copies out (`templates/*`), against the same
 * snippets. A starter is a reader who followed the page and then took the two
 * extras, with its theme bundle kept whole in `src/theme/`. So its entry is
 * the documented one with three differences, and nothing else:
 *
 * - `./styles/theme.css` and `./icons` are `./theme/theme.css` and
 *   `./theme/icons`, the bundle's folder.
 * - The table's and the charts' stylesheets follow the component styles. The
 *   `uiorg:with` marker lines around them are comments, so `code()` drops them.
 * - It registers the two icons its page draws (moon and sun), not the
 *   snippet's examples, so the lines naming icons are compared apart.
 */
describe("the starters' entries are Get Started's, from src/theme/", () => {
  const ENTRIES: Record<Framework, string> = {
    react: "templates/react/src/main.tsx",
    svelte: "templates/svelte/src/main.ts",
    vue: "templates/vue/src/main.ts",
    angular: "templates/angular/src/main.ts",
  };

  /** `lines` without the two that name icons, which every app chooses for itself. */
  const withoutIconNames = (lines: string[]) =>
    lines.filter(
      (line) =>
        !/^registerIcons\(/.test(line) &&
        !/^import \{[^}]+\} from '(lucide-react|@lucide\/\w+|@ng-icons\/lucide)'$/.test(line),
    );

  function starterEntry(framework: Framework): string[] {
    const setup = SETUP[framework];
    let lines = documentedEntry(framework).map((line) =>
      line
        .replace("'./styles/theme.css'", "'./theme/theme.css'")
        .replace("'./icons'", "'./theme/icons'"),
    );
    if (framework !== "angular") {
      lines = after(lines, code(setup.table.styles)[0]!, [
        ...code(setup.charts.styles),
        ...code(setup.blocks.styles),
      ]);
    }
    return withoutIconNames(lines);
  }

  it.each(Object.entries(ENTRIES) as [Framework, string][])("%s", (framework, file) => {
    const source = code(read(file));
    expect(withoutIconNames(source)).toEqual(starterEntry(framework));
    expect(source.find((line) => line.startsWith("registerIcons("))).toMatch(
      /^registerIcons\(\{ (lucide)?Moon, (lucide)?Sun \}\)$/,
    );
  });

  it("angular's app.config.ts is the provideIconConfig step, reading src/theme/icons.ts", () => {
    const documented = code(SETUP.angular.iconConfig);
    const call = documented.findIndex((line) => line === "provideIconConfig({");
    const close = documented.indexOf("}),", call);
    expect(call).toBeGreaterThan(-1);
    const expected = [
      ...documented.slice(0, call),
      "provideIconConfig(iconConfig),",
      ...documented.slice(close + 1),
    ];
    const routes = expected.indexOf("import { routes } from './app.routes'");
    expected.splice(routes, 0, "import { iconConfig } from '../theme/icons'");
    expect(code(read("templates/angular/src/app/app.config.ts"))).toEqual(expected);
  });

  it("angular.json lists the documented stylesheets, from src/theme/, with every extra after overlay.css", () => {
    const documented: string[] = JSON.parse(`{${SETUP.angular.stylesConfig!.code}}`).styles;
    const sheet = (snippet: string) => /"([^"]+)"/.exec(snippet)![1]!;
    const overlay = documented.findIndex((path) => path.endsWith("/overlay.css"));
    const workspace = JSON.parse(read("templates/angular/angular.json"));
    const options = Object.values<{
      architect: {
        build: { options: { styles: string[]; allowedCommonJsDependencies?: string[] } };
      };
    }>(workspace.projects)[0]!.architect.build.options;
    expect(options.styles).toEqual(
      [
        ...documented.slice(0, overlay + 1),
        sheet(SETUP.angular.table.styles),
        sheet(SETUP.angular.charts.styles),
        sheet(SETUP.angular.blocks.styles),
        ...documented.slice(overlay + 1),
      ].map((path) => (path === "src/styles/theme.css" ? "src/theme/theme.css" : path)),
    );
    expect(options.allowedCommonJsDependencies).toEqual(["striptags"]);
  });
});
