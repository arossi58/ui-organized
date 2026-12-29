import { defineConfig } from "tsup";
import { layerFile } from "../../scripts/css-layer.mjs";

/**
 * One entry: the framework-free API and, through `src/index.ts`'s side-effect
 * imports, the whole block stylesheet as `dist/index.css`, as table-core and
 * charts-core do.
 */
export default defineConfig((options) => ({
  entry: { index: "src/index.ts" },
  format: ["esm", "cjs"],
  dts: true,
  splitting: false,
  sourcemap: false,
  // Clean only for one-off builds, as table-core does: a watcher that wipes dist
  // on start races every package reading it under `pnpm dev`.
  clean: !options.watch,
  // The bundled stylesheet goes in the `ui-organized` cascade layer (#225,
  // scripts/css-layer.mjs). Each framework's package copies or inlines this file.
  onSuccess: () => layerFile("dist/index.css"),
}));
