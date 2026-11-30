/**
 * Publish the whole-stylesheet convenience entry.
 *
 * The charts ship one stylesheet, which lives in @ui-organized/charts-core. This
 * publishes it as this package's own `styles.css`, so a consumer imports one
 * path beside the component library's, mirroring
 * `@ui-organized/react-charts/styles`. It is core's bundle, copied, not a second
 * concatenation that could fall out of step with it.
 */
import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const source = join(
  dirname(require.resolve("@ui-organized/charts-core/package.json")),
  "dist/index.css",
);
const target = join(root, "dist/styles.css");

await mkdir(dirname(target), { recursive: true });
await copyFile(source, target);
console.log("copy-styles: dist/styles.css");
