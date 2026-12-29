import { defineConfig } from "tsup";

/**
 * Two entries, because this package ships two different kinds of thing.
 *
 * `index` is the JavaScript API — cva variant recipes and pure helpers. It is
 * imported by every framework package and must stay free of DOM and framework
 * references.
 *
 * The DOM-touching helpers stay out of `index`, so `index` never touches the
 * DOM, and the libraries import each by subpath:
 *
 * - `focus-modality`: pointer vs keyboard, for the text fields' focus state.
 * - `inline-scroll`: the sideways scrolling, with a button at each end, of a
 *   row too wide for its frame (Tabs).
 * - `chat`: the chat components' stick-to-bottom scrolling and auto-growing
 *   textarea.
 * - `content-name`: the name a close control's content gives it.
 * - `clipboard`: copying text, and the copy button's copied state.
 * - `form-reset`: the form components' return to their starting value when
 *   their form is reset.
 * - `image-cropper`: the ImageCropper's viewport taking its picture's shape,
 *   the zoom it reports, and when it reports its area.
 * - `marquee-fill`: how many copies of a horizontal Marquee's content fill its
 *   track, recounted as the track or the content changes width.
 * - `context-menu`: where a ContextMenu opened without a pointer hangs from,
 *   the start corner of its trigger area.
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
    "inline-scroll": "src/inlineScroll.ts",
    chat: "src/chat.ts",
    "content-name": "src/contentName.ts",
    clipboard: "src/clipboard.ts",
    "form-reset": "src/formReset.ts",
    "image-cropper": "src/imageCropper.ts",
    "marquee-fill": "src/marqueeFill.ts",
    "context-menu": "src/contextMenu.ts",
    styles: "src/styles.ts",
  },
  format: ["esm", "cjs"],
  dts: {
    entry: {
      index: "src/index.ts",
      contract: "src/contract.ts",
      "focus-modality": "src/focusModality.ts",
      "inline-scroll": "src/inlineScroll.ts",
      chat: "src/chat.ts",
      "content-name": "src/contentName.ts",
      clipboard: "src/clipboard.ts",
      "form-reset": "src/formReset.ts",
      "image-cropper": "src/imageCropper.ts",
      "marquee-fill": "src/marqueeFill.ts",
      "context-menu": "src/contextMenu.ts",
    },
  },
  splitting: false,
  sourcemap: false,
  // Clean only for one-off builds. A watcher that wipes dist on start races
  // every package reading it: under `pnpm dev` all watchers start together, and
  // a dependent whose first build lands in that gap fails and stays broken until
  // one of its own files changes. Watch builds overwrite in place instead.
  clean: !options.watch,
}));
