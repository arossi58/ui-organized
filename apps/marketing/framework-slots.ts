import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

/** `…/manifest/frameworks/vue.json?slots`, with or without dev's `&import`. */
const SLOTS_REQUEST = /\.json\?(?:[^#]*&)?slots(?:&|$)/;

/**
 * `import slots from "…/manifest/frameworks/vue.json?slots"`: the slots a
 * Svelte or Vue scan recorded, by component — `{ CallToAction: ["actions"] }`
 * — and nothing else from the file.
 *
 * The docs' code samples need those names up front, but a scan is hundreds of
 * kilobytes, and "Copy for AI" already loads the whole of it lazily
 * (src/docs/ai/frameworkManifests.ts). Importing even one field of the plain
 * `.json` would pull the whole file into the eager bundle, because that lazy
 * import needs all of it and Rollup keeps one copy of a module. The query makes
 * this a module of its own, which holds only the slots.
 */
export function frameworkSlots(): Plugin {
  return {
    name: "framework-slots",
    enforce: "pre",
    load(id) {
      if (!SLOTS_REQUEST.test(id)) return null;
      const file = id.slice(0, id.indexOf("?"));
      this.addWatchFile(file);
      const scan = JSON.parse(readFileSync(file, "utf8")) as {
        components: { codeName: string; slots?: string[] }[];
      };
      const slots = Object.fromEntries(
        scan.components.filter((c) => c.slots?.length).map((c) => [c.codeName, c.slots]),
      );
      // Still JSON: Vite's own JSON plugin turns it into a module, as it would the file.
      return JSON.stringify(slots);
    },
  };
}
