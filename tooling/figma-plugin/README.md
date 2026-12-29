# UI Organized - Theme Import (Figma plugin)

A two-way bridge between a `theme.json` (from the
[Theme Builder](../../apps/marketing/src/tools/theme-builder)) and Figma **Variables**:

- **Import** — turn a pre-made theme, or your own `theme.json`, into variable collections.
- **Export** — read your (possibly edited) variables back into a `theme.json` to load
  into the theme builder or use in code.

## Import — what it creates

Four variable collections, plus a fifth, **Icons**, when dynamic stroke scaling is
on (matched by name — existing variables are **overwritten in place**, missing ones
are **created**):

| Collection     | Mode(s)²       | Contents |
| -------------- | -------------- | -------- |
| **Primitives** | `Value`        | The global color steps the theme actually uses (`primitive.color.*`). |
| **Semantic**   | `Light`, `Dark`| One color per semantic token; each is a Figma **alias** to a Primitive (or a raw literal where the source has no primitive). |
| **Scale**      | `Value`        | `spacing/*`, `radius/*`, `component/*` and `dimension/*` (the layout constants) dimensions. |
| **Typography** | `Value`        | `font/*` (string), `weight/*`, `size/*`, `leading/*` (float). |
| **Icons**¹     | `Value`        | Per icon size, its `size` and optically-corrected `stroke` (e.g. `24px/size`, `24px/stroke`). |

¹ Only created when the theme has **dynamic stroke scaling** enabled (outline icons
with `strokeAdjustment`). Strokes scale with size in code, so the design system has
no static stroke tokens — Figma can't compute them, so the plugin materialises the
size→stroke pairs using the same algorithm the `<Icon>` component uses.

² For a Light/Dark theme. A theme with more modes gets more; see below.

Each variable is scoped to where it belongs: `component/border/width` shows up for strokes,
`component/shadow/*` and the semantic `shadow` color for effects, radii for corners.

Because semantic colors alias primitives, re-skinning the brand/neutral primitives
re-flows the whole theme — and switching the Semantic collection between **Light**
and **Dark** swaps every color at once.

## Pre-made themes

The Import tab opens on the Theme Builder's six pre-made themes: Default, Soft,
Sharp, Brutalist, Compact and Ink. Pick one to review what it would change, then
apply it. No file and no network needed: the plugin carries each theme as the
`theme.json` the builder exports for it, so a file started from Soft exports, and
loads into the builder, as the builder's Soft.

A theme replaces the values in the file's collections, as importing any
`theme.json` does. Picking another one later updates the same variables. Color
steps only the last theme used stay in Primitives; deleting them is up to you.

`src/presets.json` is generated. The themes are defined in
`apps/marketing/src/tools/theme-builder/state/presets.ts`; after changing one, or
anything a theme is derived from, run `pnpm generate:theme-presets` at the root.
A marketing unit test fails while the two differ.

## Themes with modes

A theme can have mode groups besides Light and Dark: several brands, a denser
spacing for touch, high contrast. Each collection gets one Figma mode for every
combination of the modes it varies by, and no more:

| Theme | Semantic | Scale | Typography |
| ----- | -------- | ----- | ---------- |
| Light, Dark | `Light`, `Dark` | `Value` | `Value` |
| + High contrast | `Light`, `Dark`, `High contrast` | `Value` | `Value` |
| Brand (Acme, Globex) × Color | `Acme · Light`, `Acme · Dark`, `Globex · Light`, `Globex · Dark` | `Acme`, `Globex` if the brands' radius or spacing differ | `Acme`, `Globex` if their type differs |
| + Density (Default, Mobile) | as above | `Acme · Default`, `Acme · Mobile`, … | as above |

A brand that comes in only some colour modes (`colorModes` in theme.json) gets
modes for those alone: Globex in Light only makes `Acme · Light`, `Acme · Dark`,
`Globex · Light`.

Pin a frame to a mode as usual. The default combination is always the first mode.

**Choosing modes.** For a theme with mode groups, the Import tab lists every group's
modes with a checkbox, and how many Figma modes each collection would get. Untick
the ones you don't need in this file. A group's default mode can't be left out, and
a group left with one mode disappears from the mode names: import only Globex and
Semantic is plain `Light` and `Dark`.

**Plan limits.** Figma limits the modes a collection can have on some plans. The
import adds modes in order, the default first, and stops at the limit: the
preview can't know the limit in advance, but the import says which modes it skipped
and writes nothing for them. On a plan with one mode per collection, a Light/Dark
theme imports Light.

**Re-importing keeps your mode ids.** The plugin records which Figma mode is which
combination, so frames pinned to a mode stay pinned. When a collection starts
varying by a new group, its modes are renamed rather than replaced: `Light` becomes
`Acme · Light`. Modes the theme no longer has are left in place and listed;
deleting them is up to you.

## Export — variables back to a theme.json

The **Export** tab reads the four collections back into a `theme.json` in the same DTCG
format (semantic colors become `{primitive.color.…}` references again), which you can
copy or download. Parametric metadata that variables can't represent — brand *family*,
type-scale *ratio*, line-heights, icon settings — is stashed in the document on import
and merged back in on export, so a builder → Figma → builder round-trip is lossless
when the variables weren't edited. (A file with no stashed metadata still exports a
valid token tree, with default `$extensions`.)

Modes export too. Each Figma mode maps back to its combination by the plugin's
record, else by its name, and the theme's mode groups are rewritten to the modes
the file actually has: a file that only had room for Light exports a Light theme.
A brand whose Dark mode you delete in Semantic exports in Light only, and one
you give a `Globex · Dark` mode exports in Dark too.
A mode you add yourself to a collection that varies by one group, such as `High
contrast` beside `Light` and `Dark` in Semantic, exports as a new mode of that
group. The Theme Builder can't derive such a mode from its inputs, so it will
list its colors as replaced; `@ui-organized/react-vite` and `uiorg theme` use them
as they are.

Load the result back with **Import theme** in the theme builder's Color panel, or
build it straight into code with `@ui-organized/react-vite`. The builder keeps its
inputs, not individual variables: it restores brand, neutral and tint, primary shade,
type scale, line heights, fonts and weights, radius and spacing bases, icons and the
advanced settings (border width, popup radius, shadow, re-pointed colors), then
re-derives everything else from them. For a Light/Dark theme it keeps semantic colors
edited in Figma as advanced colors. Edits to chart colors, primitives, spacing or radius,
and color edits in a theme with more modes, are replaced, and the builder lists which ones. The Vite plugin
reads the token values as they are, so keep the exported `theme.json` as your source,
built that way, if those edits need to survive.

## Develop

```sh
pnpm --filter @ui-organized/figma-plugin build      # one-off → dist/code.js + dist/ui.html
pnpm --filter @ui-organized/figma-plugin dev        # watch
pnpm --filter @ui-organized/figma-plugin typecheck
pnpm --filter @ui-organized/figma-plugin test       # import → export through an in-memory Figma
```

What a theme becomes in Figma (`src/collections.ts`), which existing mode is which
(`src/reconcileModes.ts`) and the export (`src/exportModel.ts`) are pure, so the
tests run them without Figma. `test/fakeFigma.ts` stands in for the Variables API,
mode limit included. `@ui-organized/tokens/theme-document` reads and writes the
theme.json, as it does for the Theme Builder, react-vite and the CLI; it is bundled
into the sandbox, which runs ES2017 with ES2020 built-ins, so that module calls
nothing newer (a test there checks).

## Run in Figma

1. Build (above).
2. Figma desktop → **Plugins → Development → Import plugin from manifest…** and pick
   `tooling/figma-plugin/manifest.json`.
3. Run the plugin, drop in / paste your exported `theme.json`, and click **Import**.

The plugin is fully offline — no network access is requested, and it collects or
transmits no data.

## Publishing

See [PUBLISHING.md](./PUBLISHING.md) for the Figma Community submission checklist
(build, manifest review, listing assets, QA) and
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for bundled open-source
attribution (React, Base UI, the icon sets, and Roboto/OFL).
