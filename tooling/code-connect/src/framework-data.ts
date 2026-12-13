/**
 * Everything the AI surface needs about Svelte, Vue and Angular, read from a repo
 * checkout: each library's export surface (what it ships, under which names, from
 * which package), its own scanned manifest, and its version.
 *
 * Node-only. The docs generator and the repo MCP server call it directly; the
 * published `@ui-organized/mcp` serialises its result at build time and reads the
 * JSON instead, because a consumer has no source to read.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { surfaceFromSources, type DocFramework, type FrameworkSurface } from "./frameworks.js";
import type { ComponentManifest } from "./schema.js";

export type OtherFramework = Exclude<DocFramework, "react">;
export const OTHER_FRAMEWORKS: readonly OtherFramework[] = ["svelte", "vue", "angular"];

/** One library's data, as the read tools and the spec generator consume it. */
export interface FrameworkData {
  surface: FrameworkSurface;
  /** Its own scan, `manifest/frameworks/<framework>.json`; absent until it has a scanner. */
  manifest?: ComponentManifest;
  version: string;
}

/** A file's text, or nothing when the package isn't in this checkout. */
function source(repo: string, path: string): string[] {
  const abs = join(repo, path);
  return existsSync(abs) ? [readFileSync(abs, "utf8")] : [];
}

/** `.ts` files directly in `dir`, then one level down — the globs the docs site uses. */
function angularSourcesIn(repo: string, dir: string, depths: Array<1 | 2>): string[] {
  const root = join(repo, dir);
  if (!existsSync(root)) return [];
  const isSource = (name: string) => name.endsWith(".ts") && !name.endsWith(".spec.ts");
  const out: string[] = [];
  for (const item of readdirSync(root, { withFileTypes: true })) {
    if (depths.includes(1) && item.isFile() && isSource(item.name)) {
      out.push(readFileSync(join(root, item.name), "utf8"));
    }
    if (depths.includes(2) && item.isDirectory()) {
      for (const name of readdirSync(join(root, item.name)).filter(isSource)) {
        out.push(readFileSync(join(root, item.name, name), "utf8"));
      }
    }
  }
  return out;
}

/**
 * Every component `.vue` file under each `src`, by repo-relative path — the
 * files the docs site globs, without fixtures or a package's `internal/` parts.
 */
function vueComponentsIn(repo: string, dirs: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string): void => {
    for (const item of readdirSync(join(repo, dir), { withFileTypes: true })) {
      const path = `${dir}/${item.name}`;
      if (item.isDirectory()) {
        if (item.name !== "internal" && item.name !== "node_modules") walk(path);
      } else if (item.name.endsWith(".vue") && !item.name.endsWith(".fixture.vue")) {
        out[path] = readFileSync(join(repo, path), "utf8");
      }
    }
  };
  for (const dir of dirs) if (existsSync(join(repo, dir))) walk(dir);
  return out;
}

/** A library's own scan, when this checkout has one. */
function scanOf(repo: string, fw: OtherFramework): ComponentManifest | undefined {
  const path = join(repo, "manifest/frameworks", `${fw}.json`);
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as ComponentManifest) : undefined;
}

/** The export surface of each library, built by the same function the docs site's framework switcher uses. */
export function loadFrameworkSurfaces(repo: string): Record<OtherFramework, FrameworkSurface> {
  const svelteScan = scanOf(repo, "svelte");
  return {
    svelte: surfaceFromSources("svelte", {
      barrels: source(repo, "packages/svelte/src/lib/index.ts"),
      addOns: [
        { packageName: "@ui-organized/svelte-table", barrels: source(repo, "packages/svelte-table/src/lib/index.ts") },
        { packageName: "@ui-organized/svelte-charts", barrels: source(repo, "packages/svelte-charts/src/lib/index.ts") },
        { packageName: "@ui-organized/svelte-blocks", barrels: source(repo, "packages/svelte-blocks/src/lib/index.ts") },
      ],
      ...(svelteScan ? { manifest: svelteScan } : {}),
    }),
    vue: surfaceFromSources("vue", {
      barrels: source(repo, "packages/vue/src/index.ts"),
      addOns: [
        { packageName: "@ui-organized/vue-table", barrels: source(repo, "packages/vue-table/src/index.ts") },
        { packageName: "@ui-organized/vue-charts", barrels: source(repo, "packages/vue-charts/src/index.ts") },
        { packageName: "@ui-organized/vue-blocks", barrels: source(repo, "packages/vue-blocks/src/index.ts") },
      ],
      vueComponents: vueComponentsIn(repo, [
        "packages/vue/src",
        "packages/vue-table/src",
        "packages/vue-charts/src",
        "packages/vue-blocks/src",
      ]),
    }),
    angular: surfaceFromSources("angular", {
      barrels: source(repo, "packages/angular/src/public-api.ts"),
      addOns: [
        {
          packageName: "@ui-organized/angular-table",
          barrels: source(repo, "packages/angular-table/src/public-api.ts"),
        },
        {
          packageName: "@ui-organized/angular-charts",
          barrels: source(repo, "packages/angular-charts/src/public-api.ts"),
        },
        {
          packageName: "@ui-organized/angular-blocks",
          barrels: source(repo, "packages/angular-blocks/src/public-api.ts"),
        },
      ],
      angularSources: [
        ...angularSourcesIn(repo, "packages/angular/src/lib", [2]),
        ...angularSourcesIn(repo, "packages/angular-table/src/lib", [1, 2]),
        ...angularSourcesIn(repo, "packages/angular-charts/src/lib", [1]),
        ...angularSourcesIn(repo, "packages/angular-blocks/src/lib", [1]),
      ],
    }),
  };
}

export function packageVersion(repo: string, dir: string): string {
  return (JSON.parse(readFileSync(join(repo, "packages", dir, "package.json"), "utf8")) as { version: string }).version;
}

/** Surface, own manifest and version for each of Svelte, Vue and Angular. */
export function loadFrameworkData(repo: string): Record<OtherFramework, FrameworkData> {
  const surfaces = loadFrameworkSurfaces(repo);
  const out = {} as Record<OtherFramework, FrameworkData>;
  for (const fw of OTHER_FRAMEWORKS) {
    const manifest = scanOf(repo, fw);
    out[fw] = {
      surface: surfaces[fw],
      ...(manifest ? { manifest } : {}),
      version: packageVersion(repo, fw),
    };
  }
  return out;
}
