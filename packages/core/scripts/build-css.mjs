/**
 * Copy the raw component stylesheets into `dist/` so they can be imported one
 * at a time.
 *
 * The framework packages do `import "@ui-organized/core/components/Button/Button.css"`
 * rather than pulling the whole bundle. In Svelte and Vue that import survives
 * into the published module, which is what keeps a consumer who uses three
 * components from shipping all sixty-six stylesheets; React's build reads the
 * same files to assemble its own `styles.css`. Either way the files have to
 * exist individually under `dist/`, mirroring `src/`, and no bundler will put
 * them there — hence this script.
 *
 * Each copy is wrapped in the `ui-organized` cascade layer on the way (#225,
 * scripts/css-layer.mjs), and so is `dist/styles.css`, the bundle tsup builds
 * from the same sources. React's `index.css` and every other package's copy are
 * assembled from these files, so this is the one place core's CSS is layered.
 *
 * Runs after tsup, which owns `clean`, so this must not run before it.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { layerFile, wrapInLayer } from "../../../scripts/css-layer.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const dist = join(root, "dist");

async function* cssFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* cssFiles(full);
    else if (entry.name.endsWith(".css")) yield full;
  }
}

let copied = 0;
for await (const file of cssFiles(src)) {
  const target = join(dist, relative(src, file));
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, wrapInLayer(await readFile(file, "utf8"), file));
  copied += 1;
}
await layerFile(join(dist, "styles.css"));

console.log(
  `build-css: copied ${copied} stylesheet${copied === 1 ? "" : "s"} to dist/, in the ui-organized layer`,
);
