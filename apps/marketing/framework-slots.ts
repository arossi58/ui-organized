import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

/** `…/manifest/frameworks/vue.json?slots`, with or without dev's `&import`. */
const SLOTS_REQUEST = /\.json\?(?:[^#]*&)?slots(?:&|$)/;

/** `item-media` → `itemMedia`, the name a Vue slot's prop would have. */
const camel = (name: string) => name.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

/**
 * `import slots from "…/manifest/frameworks/vue.json?slots"`: the slots a
 * Svelte or Vue scan recorded, and of each component's props only those named
 * like one of its slots, so code-connect's `textSlotNamesOf` can tell a slot
 * that also takes text from one that takes content alone. Nothing else from
 * the file: `{ components: [{ codeName, slots, props }] }`.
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
        components: {
          codeName: string;
          slots?: string[];
          props?: { name: string; type: string }[];
        }[];
      };
      const components = scan.components
        .filter((c) => c.slots?.length)
        .map(({ codeName, slots = [], props = [] }) => {
          const names = new Set(slots.flatMap((slot) => [slot, camel(slot)]));
          const named = props
            .filter((p) => names.has(p.name))
            .map(({ name, type }) => ({ name, type }));
          return { codeName, slots, props: named };
        });
      // Still JSON: Vite's own JSON plugin turns it into a module, as it would the file.
      return JSON.stringify({ components });
    },
  };
}
