# Publishing to the Figma Community

Checklist to get **UI Organized - Theme Import** approved. Items marked 🖐 are done
in the Figma desktop app / publish form, not in this repo.

## 1. Build the production artifacts

```sh
pnpm --filter @ui-organized/figma-plugin build
```

Produces `dist/code.js` (sandbox) and `dist/ui.html` (UI, fully inlined — JS, CSS,
and the Roboto woff2 fonts as data URIs). The manifest points at both. `dist/` is
gitignored; Figma bundles these local files at publish time.

## 2. Manifest — already review-ready

`manifest.json` is set up to pass review:

- `editorType: ["figma"]` — Variables are a Figma-design feature.
- `documentAccess: "dynamic-page"` — the plugin uses only the **async** variable
  getters (`getLocalVariableCollectionsAsync`, `getLocalVariablesAsync`), as this
  mode requires.
- `networkAccess: { "allowedDomains": ["none"] }` — the plugin makes **no network
  requests**. React, the component library and the fonts are all bundled/inlined.
- **Only stable APIs**, no `enableProposedApi`, no `eval`/remote code, no
  `clientStorage`. (Verified: a scan of `dist/code.js` finds 0 of these.)
- No `permissions` requested — it only touches **local** variables, never
  `figma.teamLibrary`.

## 3. Plugin id 🖐

The `id` in `manifest.json` is a development placeholder. The first time you
**Publish** from Figma desktop (Plugins → Development → *UI Organized - Theme
Import* → Publish…), Figma assigns the official numeric id and writes it back into
`manifest.json`. Commit that change.

## 4. Listing assets 🖐 (prepare before submitting)

- **Plugin icon** — 128 × 128 px PNG.
- **Cover art** — 1920 × 960 px (no essential text near edges).
- **Name**: UI Organized - Theme Import
- **Tagline** (≤ a sentence): e.g. "Import your design tokens into Figma Variables."
- **Description**: start from one of six pre-made themes or bring your own; what it
  does (creates/updates Primitives, Semantic [Light/Dark,
  aliased], Scale, Typography, and — when stroke scaling is on — Icons), and how to
  get a `theme.json` (export from the UI Organized theme builder).
- **Tags / category**: Design systems, Tokens, Variables.
- **Support contact**: a real email or URL.

## 5. Data & privacy 🖐

In the publish form, declare that the plugin **does not collect or transmit any
data**. It reads a pre-made theme bundled with it, or a `theme.json` the user
pastes/uploads, and writes local Variables;
nothing leaves the document (`networkAccess: none`).

## 6. Pre-submit QA (run in a real Figma file)

- Fresh file → Import: **Primitives, Semantic, Scale, Typography** collections
  appear; Semantic has **Light + Dark** modes; semantic colors show as aliases to
  Primitives; switching mode reflows colors.
- A theme with **stroke adjustment on (outline)** → an **Icons** collection with
  `<size>px/size` + `<size>px/stroke` pairs. With it off, or solid icons → no Icons
  collection.
- **Pre-made themes**: pick each of the six on the Import tab → its review opens with
  its name; apply → no warnings. Pick another → the same variables update, and
  anything bound to them changes with it.
- **Re-import** the same file → variables update in place (banner counts as
  "Import complete"), no duplicates.
- **Export tab** → "Export from Figma" produces a `theme.json`; Copy and Download
  both work. Import a theme then export it → reproduces it (round-trip), and the
  result loads back into the theme builder via its *Import Theme* control.
- **Error handling** → invalid JSON and non-theme JSON both show the failure
  banner, not a crash.
- **A theme with modes**: make one in the theme builder. On its Themes page, + in
  Color adds Brand 1; give the Default card "Include high contrast", turn Brand 1's
  Dark off and give it its own brand colour; + in Density adds Mobile. Export it.
  - The import picker lists each group's modes, with the Figma modes each
    collection would get; unticking a mode lowers the counts.
  - Semantic gets a mode per combination the theme has (`Default · Light`,
    `Brand 1 · Light`, the high-contrast ones) and **no `Brand 1 · Dark`**. Scale
    gets Default and Mobile.
  - Re-import: no duplicate modes, and a frame pinned to a mode stays pinned.
  - Export → load the result in the builder's *Import Theme*: the same brands,
    switches (Brand 1 Light only) and Mobile.
  - Delete a brand's Dark mode in Semantic and export: a warning says the brand
    exports without Dark, and the theme.json reads back in the builder.
  - On a plan with a mode limit, the import adds modes up to it, default first,
    and lists what it skipped.
- Third-party notices: see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

## 7. Submit 🖐

Publish from Figma desktop. Optionally add a reviewer note: "Test data: pick a
theme on the Import tab, or export a `theme.json` from the UI Organized theme builder
and paste/upload it there."
