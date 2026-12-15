/**
 * The example app uses every component the design system ships.
 *
 * The theme builder's preview is the example app and nothing else, so a
 * component the app never renders is a component nobody can see themed. This
 * holds the app to the manifest: a new component fails here until some page
 * uses it, the way a real product would.
 *
 * "Every component" means every family, a directory under `src/components/`
 * (Menu, not each of MenuItem, MenuSeparator and the rest). The table package's
 * parts are the exception: `DataTable` composes them, so it stands for them all.
 *
 * The blocks are held to it too. A block renders library components itself, so
 * a family the app only reaches through a block counts as used while the app
 * imports that block (`RENDERED_BY`): the landing page's HeaderNav is its
 * NavigationMenu, themed and on screen.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const APP_DIR = fileURLToPath(new URL(".", import.meta.url));
const MANIFEST = fileURLToPath(new URL("../../../../../../../manifest/components.json", import.meta.url));

/** Families the app does not import itself, and why. */
const EXEMPT: Record<string, string> = {
  "react/context": "IconProvider wraps the app in PreviewContainer, which drives it from the Icons section.",
  "react-blocks/Container":
    "It draws nothing of its own: every Section's inner column carries the same classes (blockContainerStyles), so each block on the landing page lays out, and takes the width and gutter hooks, as a Container does.",
};

/**
 * Families the app renders only inside a block, and the block that renders them.
 * Each counts as used only while the app imports that block.
 */
const RENDERED_BY: Record<string, { pkg: string; name: string }> = {
  "react/NavigationMenu": { pkg: "@ui-organized/react-blocks", name: "HeaderNav" },
  "react/FeaturedIcon": { pkg: "@ui-organized/react-blocks", name: "FeatureGrid" },
  "react/Marquee": { pkg: "@ui-organized/react-blocks", name: "LogoCloud" },
  "react/Timer": { pkg: "@ui-organized/react-blocks", name: "Banner" },
  // The Store's product list is a ProductGrid, which draws a ProductCard for each product.
  "react-blocks/ProductCard": { pkg: "@ui-organized/react-blocks", name: "ProductGrid" },
  // A product's gallery is ProductHeader's Carousel.
  "react/Carousel": { pkg: "@ui-organized/react-blocks", name: "ProductHeader" },
  // The Store's price filter is CategoryFilters' pair of Ranges.
  "react/Range": { pkg: "@ui-organized/react-blocks", name: "CategoryFilters" },
  // The stars on every product card are ProductGrid's read-only RatingGroup.
  "react/RatingGroup": { pkg: "@ui-organized/react-blocks", name: "ProductGrid" },
  // The message under the Sign in page's code boxes (verify mode) is the
  // FieldError AuthForm draws beside its PinInput. Security settings no
  // longer draws one of its own: the Password section's errors are its fields'.
  "react/FieldError": { pkg: "@ui-organized/react-blocks", name: "AuthForm" },
  // The Inbox and the Store's support chat are ChatPanels. Each thread is the
  // panel's MessageScroller, its system lines and "is typing" row are Markers,
  // and its composer is a PromptInput; neither page draws them itself.
  "react/MessageScroller": { pkg: "@ui-organized/react-blocks", name: "ChatPanel" },
  "react/Marker": { pkg: "@ui-organized/react-blocks", name: "ChatPanel" },
  "react/PromptInput": { pkg: "@ui-organized/react-blocks", name: "ChatPanel" },
};

const PACKAGES = ["react", "react-charts", "react-blocks"] as const;

interface ManifestEntry {
  codeName: string;
  codePath: string;
}

function families(): Map<string, string[]> {
  const { components } = JSON.parse(readFileSync(MANIFEST, "utf8")) as { components: ManifestEntry[] };
  const out = new Map<string, string[]>();
  for (const c of components) {
    const m = /^packages\/([^/]+)\/src\/(?:components\/)?([^/]+)/.exec(c.codePath);
    if (!m || !(PACKAGES as readonly string[]).includes(m[1]!)) continue;
    const key = `${m[1]}/${m[2]}`;
    out.set(key, [...(out.get(key) ?? []), c.codeName]);
  }
  return out;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !name.endsWith(".test.ts") ? [path] : [];
  });
}

/** Value imports (not `type` ones) from each design-system package, across the app. */
function importedNames(): Record<string, Set<string>> {
  const out: Record<string, Set<string>> = {
    "@ui-organized/react": new Set(),
    "@ui-organized/react-charts": new Set(),
    "@ui-organized/react-table": new Set(),
    "@ui-organized/react-blocks": new Set(),
  };
  const re = /import\s*\{([^}]*)\}\s*from\s*["'](@ui-organized\/react(?:-charts|-table|-blocks)?)["']/g;
  for (const file of sourceFiles(APP_DIR)) {
    for (const [, list, pkg] of readFileSync(file, "utf8").matchAll(re)) {
      for (const raw of list!.split(",")) {
        const spec = raw.trim();
        if (!spec || spec.startsWith("type ")) continue;
        out[pkg!]!.add(spec.split(/\s+as\s+/)[0]!.trim());
      }
    }
  }
  return out;
}

describe("example app coverage", () => {
  const fams = families();
  const imported = importedNames();

  it("reads the manifest", () => {
    // 90 React families and 5 charts when this was written; a big drop means the
    // grouping, not the library, changed.
    expect(fams.size).toBeGreaterThan(80);
  });

  it("uses at least one export of every component family", () => {
    const missing: string[] = [];
    for (const [family, names] of fams) {
      if (EXEMPT[family]) continue;
      const pkg = `@ui-organized/${family.split("/")[0]}`;
      const via = RENDERED_BY[family];
      if (via && imported[via.pkg]!.has(via.name)) continue;
      if (!names.some((n) => imported[pkg]!.has(n))) missing.push(`${family} (${names.join(", ")})`);
    }
    expect(missing, `No page of the example app uses:\n  ${missing.join("\n  ")}`).toEqual([]);
  });

  it("uses DataTable, which stands for the table package's parts", () => {
    expect(imported["@ui-organized/react-table"]!.has("DataTable")).toBe(true);
  });

  it("exempts only families that exist", () => {
    for (const family of Object.keys(EXEMPT)) expect(fams.has(family), family).toBe(true);
  });

  it("counts a family through a block only when that block renders it", () => {
    for (const [family, { pkg, name }] of Object.entries(RENDERED_BY)) {
      expect(fams.has(family), family).toBe(true);
      expect(fams.get(`${pkg.slice("@ui-organized/".length)}/${name}`), `${name} is a block`).toContain(name);
    }
  });
});
