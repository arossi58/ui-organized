/**
 * Specs for Svelte and Vue come from each library's OWN scan
 * (`manifest/frameworks/<framework>.json`), not React's prop table.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildComponentSpec } from "../src/component-spec.js";
import { projectRules } from "../src/ai-context-rules.js";
import { loadFrameworkSurfaces } from "../src/framework-data.js";
import { frameworkUsage, resolveTarget, setupImportsFor, surfaceFromSources } from "../src/frameworks.js";
import { COMPONENT_SLUGS } from "../src/usage/index.js";
import type { ComponentManifest } from "../src/schema.js";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const read = (p: string) => JSON.parse(readFileSync(join(REPO, p), "utf8")) as ComponentManifest;
const manifest = read("manifest/components.json");
const latest = { generatedAt: "", hashes: {} };
const entry = (name: string) => manifest.components.find((c) => c.codeName === name)!;

const VUE = surfaceFromSources("vue", { barrels: [readFileSync(join(REPO, "packages/vue/src/index.ts"), "utf8")] });
const SVELTE = surfaceFromSources("svelte", { barrels: [readFileSync(join(REPO, "packages/svelte/src/lib/index.ts"), "utf8")] });

function spec(framework: "vue" | "svelte", name: string) {
  const surface = framework === "vue" ? VUE : SVELTE;
  const target = resolveTarget(framework, name, surface)!;
  return buildComponentSpec(entry(name), manifest, latest, "0.0.0", {
    framework,
    target,
    frameworkManifest: read(`manifest/frameworks/${framework}.json`),
  });
}

/** The spec exactly as `get_component` and the static files build it: whole surface included. */
const SURFACES = loadFrameworkSurfaces(REPO);
function servedSpec(framework: "svelte" | "vue" | "angular", name: string) {
  const surface = SURFACES[framework];
  const target = resolveTarget(framework, name, surface)!;
  return buildComponentSpec(entry(name), manifest, latest, "0.0.0", {
    framework,
    target,
    frameworkManifest: read(`manifest/frameworks/${framework}.json`),
    surface,
  });
}

describe("framework specs from each library's own scan", () => {
  it("lists Vue Button's asChild and cites the Vue source", () => {
    const text = spec("vue", "Button");
    expect(text).toContain("| `asChild` |");
    expect(text).toContain("packages/vue/src/components/Button/Button.types.ts");
    expect(text).not.toContain("scanned from the React component");
  });

  it("lists Vue Select's v-model prop instead of React's callback", () => {
    const text = spec("vue", "Select");
    expect(text).toContain("| `modelValue` |");
  });

  it("expands Svelte's shared size alias into its values", () => {
    expect(spec("svelte", "Button")).toMatch(/\| `size` \| `"sm"` \\\| `"md"` \\\| `"lg"` \|/);
  });

  it("imports from the library's own package", () => {
    expect(spec("svelte", "Button")).toContain("@ui-organized/svelte");
  });
});

describe("specs write out the types their props name", () => {
  const SELECT_OPTION = "- `SelectOption` is `{ value: string; label: string; disabled?: boolean }`";

  it("gives React's and Vue's Select the option's shape", () => {
    expect(buildComponentSpec(entry("Select"), manifest, latest, "0.0.0")).toContain(SELECT_OPTION);
    expect(spec("vue", "Select")).toContain(SELECT_OPTION);
  });

  it("uses the library's own declaration, not React's", () => {
    const tabs = servedSpec("svelte", "Tabs");
    expect(tabs).toContain("- `TabItem` is `{ value: string | number; label: string | Snippet;");
    expect(tabs).not.toContain("ReactNode; content");
  });

  it("lists a React alias's values in the table, as the other libraries' specs do", () => {
    const text = buildComponentSpec(entry("Tooltip"), manifest, latest, "0.0.0");
    expect(text).toContain('| `side` | `"top"` \\| `"right"` \\| `"bottom"` \\| `"left"` |');
    expect(text).not.toContain("TooltipSide");
  });

  it("writes Angular's from its own scan, through the checker", () => {
    const tree = servedSpec("angular", "TreeView");
    expect(tree).toContain(
      "- `TreeViewNode` is `{ id: string; label: string; children?: TreeViewNode[]; icon?: string | IconGlyph; disabled?: boolean }`",
    );
    expect(servedSpec("angular", "Select")).toContain(SELECT_OPTION);
  });
});

describe("specs never send another library's reader to React", () => {
  it("points at the library's own index, and counts components rather than manifest entries", () => {
    const text = spec("vue", "Button");
    expect(text).toContain("https://uiorganized.com/llms-vue.txt");
    expect(text).not.toContain("https://uiorganized.com/llms.txt");
    // One per docs page, as Copy for AI says, not one per manifest entry.
    // Counted, so a new component needs no edit here.
    const pages = COMPONENT_SLUGS.length;
    expect(pages).toBeLessThan(manifest.components.length);
    expect(text).toContain(`${pages} components — https://uiorganized.com/llms-vue.txt`);
    expect(text).not.toContain(`${manifest.components.length} components`);
    expect(buildComponentSpec(entry("Button"), manifest, latest, "0.0.0")).toContain(
      `${pages} components — https://uiorganized.com/llms.txt`,
    );
  });

  it("doesn't tell a Vue reader to use React's `render`", () => {
    const text = spec("vue", "Button");
    expect(text).not.toContain("`render`");
    expect(text).not.toContain("={");
  });

  it("does tell a React reader: Button's `render` is in its table", () => {
    expect(buildComponentSpec(entry("Button"), manifest, latest, "0.0.0")).toContain(
      "| `render` | `React.ReactElement` | no | — | Render the button as a supplied element (e.g. an `<a>` or router `Link`)",
    );
  });

  it("names every element an Angular directive's selector accepts", () => {
    expect(servedSpec("angular", "Button")).toContain(
      "- `UioButton` is an attribute directive (`button[uioButton], a[uioButton]`). Put it on a " +
        "`<button>` or `<a>` element you write yourself: `<button uioButton>` or `<a uioButton>`.",
    );
    // A single-element selector reads as it always has.
    expect(servedSpec("angular", "Switch")).toMatch(/- `UioSwitch` is an attribute directive\. Put it on a `<\w+>` you write yourself/);
  });

  it("names the Angular classes in a usage guide's cross-references", () => {
    const text = servedSpec("angular", "Button");
    expect(text).toContain("Use `UioSwitch` or `UioToggle` instead.");
    expect(text).toContain("- `UioToggle`: when");
    expect(text).not.toContain("`Switch`");
  });

  it("never offers Heroicons to Svelte, which has no adapter for it", () => {
    for (const name of ["Button", "Icon", "Tag"]) expect(servedSpec("svelte", name)).not.toMatch(/heroicons/i);
  });

  it("writes the icon hint in each library's own binding syntax", () => {
    expect(servedSpec("vue", "Button")).toContain(':icon="CircleAlert"');
    expect(servedSpec("angular", "Button")).toContain('icon="circle-alert"');
    expect(servedSpec("angular", "Button")).not.toContain("icon={");
  });

  it("imports the stylesheets by the `.css` subpath TypeScript 6 accepts outside React", () => {
    for (const framework of ["svelte", "vue", "angular"] as const) {
      const sheets = setupImportsFor(framework, { table: true }).filter((i) => i.includes("/styles"));
      expect(sheets).toEqual([
        `@ui-organized/${framework}/styles.css`,
        `@ui-organized/${framework}-table/styles.css`,
      ]);
    }
    expect(spec("vue", "Button")).toContain("import '@ui-organized/vue/styles.css';");
    // React's bare subpath ships type declarations, and Get started uses it.
    expect(setupImportsFor("react", { table: true })).toContain("@ui-organized/react/styles");
  });
});

describe("projectRules per library", () => {
  it("points each library at its own spec path and index", () => {
    expect(projectRules("@ui-organized/vue", "vue").join("\n")).toContain("/ai/vue/<Component>.md");
    expect(projectRules("@ui-organized/vue", "vue").join("\n")).toContain("/llms-vue.txt");
    expect(projectRules("@ui-organized/react").join("\n")).toContain("/ai/<Component>.md");
  });

  it("adds the library's markup conventions, and none for React", () => {
    expect(projectRules("@ui-organized/svelte", "svelte").join("\n")).toContain("`class` (never `className`)");
    expect(projectRules("@ui-organized/angular", "angular").join("\n")).toContain("`<button uioButton>`");
    expect(projectRules("@ui-organized/react")).toHaveLength(5);
  });

  it("sends a Figma link to Figma's own MCP first, while nothing is linked", () => {
    const rules = projectRules("@ui-organized/vue", "vue").join("\n");
    expect(rules).toContain("`get_design_context`");
    expect(rules.indexOf("`get_design_context`")).toBeLessThan(rules.indexOf("`get_figma_frame`"));
    expect(rules).not.toContain("call `get_figma_frame` first");
  });
});

describe("slots, read from each library as it is", () => {
  const slotsOf = (framework: "svelte" | "vue" | "angular", name: string) =>
    resolveTarget(framework, name, SURFACES[framework])?.slots ?? {};

  it("knows CallToAction takes its actions in a slot in all three", () => {
    // `only`: no prop of that name takes text, so text goes in the slot too.
    expect(slotsOf("svelte", "CallToAction").actions).toEqual({ name: "actions", only: true });
    expect(slotsOf("vue", "CallToAction").actions).toEqual({ name: "actions", only: true });
    expect(slotsOf("angular", "CallToAction").actions).toMatchObject({
      marker: "UioCallToActionActions",
      selector: { element: "div", attribute: "uioCallToActionActions" },
    });
  });

  it("puts text in a slot only where no prop of that name takes it", () => {
    const usage = (framework: "svelte" | "vue", name: string, args: Record<string, unknown>) =>
      frameworkUsage(resolveTarget(framework, name, SURFACES[framework])!, args);
    expect(usage("svelte", "KanbanBoard", { emptyColumn: "No cards" })).toContain(
      "{#snippet emptyColumn()}No cards{/snippet}",
    );
    expect(usage("vue", "KanbanBoard", { emptyColumn: "No cards" })).toContain(
      "<template #empty-column>No cards</template>",
    );
    expect(usage("svelte", "Input", { startAddon: "$" })).toBe('<Input startAddon="$" />');
    expect(usage("vue", "Input", { startAddon: "$" })).toBe('<Input start-addon="$" />');
  });

  it("finds a block's children marker, and the library's slots too", () => {
    expect(slotsOf("angular", "Hero").children?.marker).toBe("UioHeroContent");
    expect(slotsOf("angular", "EmptyState").actions?.marker).toBe("UioEmptyStateActions");
    expect(Object.keys(slotsOf("vue", "EmptyState")).sort()).toEqual(["actions", "media"]);
  });

  it("leaves out a scoped slot and a snippet with arguments", () => {
    // FeatureGrid's per-item media is handed each item; a top-level node can't fill it.
    expect(slotsOf("vue", "FeatureGrid").itemMedia).toBeUndefined();
    expect(slotsOf("svelte", "FeatureGrid").itemMedia).toBeUndefined();
    expect(slotsOf("angular", "FeatureGrid").itemMedia).toBeUndefined();
  });

  it("doesn't mistake a compound part for a slot", () => {
    // `UioDialogTitle` is named like a marker, but `uio-dialog` never projects it.
    expect(slotsOf("angular", "Dialog").title).toBeUndefined();
  });
});
