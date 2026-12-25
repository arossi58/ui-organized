import { defineConfig } from "tsup";

/**
 * Two entries, because this package ships two different kinds of thing.
 *
 * `index` is the JavaScript API — cva variant recipes and pure helpers. It is
 * imported by every framework package and must stay free of DOM and framework
 * references.
 *
 * `focus-modality`, `chat` and `form-reset` are the DOM-touching helpers: pointer
 * vs keyboard, for the text fields' focus state, the chat components'
 * stick-to-bottom scrolling and auto-growing textarea, and the form components'
 * return to their starting value when their form is reset. They stay out of `index` so `index` never touches the DOM; the
 * libraries import them by subpath.
 *
 * `styles` exists only for its side effects: it imports every component
 * stylesheet in cascade order, so esbuild emits `dist/styles.css` as one
 * bundle. This is deliberately the *same mechanism* `@ui-organized/react` uses
 * to produce its own `dist/index.css` — same bundler, same ordering semantics —
 * rather than a hand-rolled concatenator that could drift from it. The
 * near-empty `dist/styles.mjs` it also emits is unused and harmless.
 *
 * Raw per-component CSS is copied into `dist/components/**` separately by
 * `scripts/build-css.mjs`, because bundlers cannot do that and the framework
 * packages import those files individually to keep CSS tree-shakeable.
 */
export default defineConfig((options) => ({
  entry: {
    index: "src/index.ts",
    contract: "src/contract.ts",
    "focus-modality": "src/focusModality.ts",
    chat: "src/chat.ts",
    "form-reset": "src/formReset.ts",
    styles: "src/styles.ts",
  },
  format: ["esm", "cjs"],
  dts: { entry: { index: "src/index.ts", contract: "src/contract.ts", "focus-modality": "src/focusModality.ts", chat: "src/chat.ts", "form-reset": "src/formReset.ts" } },
  splitting: false,
  sourcemap: false,
  // Clean only for one-off builds. A watcher that wipes dist on start races
  // every package reading it: under `pnpm dev` all watchers start together, and
  // a dependent whose first build lands in that gap fails and stays broken until
  // one of its own files changes. Watch builds overwrite in place instead.
  clean: !options.watch,
}));
