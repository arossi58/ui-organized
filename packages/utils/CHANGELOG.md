# @ui-organized/utils

## 4.2.1

### Patch Changes

- 85b7d59: In dark mode, error text and the red label of a destructive Menu or ContextMenu item, ghost destructive Button and Chip now reach 4.5:1 on every surface. Both tokens, `--color-status-error-message` and `--color-interactive-destructive-default-ghost`, move to `crimson.900` (#ff5e54) in dark mode. Before, Attachment's error text stood at 2.63:1 on the page and a Menu's Delete item at 4.32:1. Light mode is unchanged. The contrast test now holds both pairs at AA for every brand and neutral, not only in high contrast.

  The token stylesheet and every Theme Builder export now set `color-scheme` with each mode (`dark` on the default `:root`, `light` or `dark` on each `[data-theme]` block and inverse section). Scrollbars, form controls, autofill and native date pickers follow the theme, where before they stayed light on a dark page. The starters' `src/theme/` files carry both changes.

  LinkPage's link details are no longer faded to 80%. Faded, they fell under 4.5:1 on any brand whose button label stands below about 5.9:1 on its fill.

  Light-mode Tags with emphasis still fall short of 4.5:1. That gap is in the palette and is not changed here.

## 4.2.0

### Minor Changes

- 2875f23: Charts take the theme's brand colour. Slot 1 of the chart palette, `--color-chart-1`, is now the brand, so a single-series chart is drawn in the brand.
  - Slot 1 is the step a primary button rests on, walked to 3:1 on the surfaces when it falls short. `--color-chart-brand` is the same colour.
  - Slots 2 to 14 are chosen for the brand by the palette's existing checks, so every brand keeps its series apart for colour-blind and full-colour readers. `resolveSemanticColors` and `resolveSemanticRefs` choose them, so the Theme Builder previews and exports them. The shipped CSS holds the palette for `mars`, the default brand, so every chart's colours change in this release.
  - `--color-chart-other` steps toward contrast from grey 1500 when that is too close to the brand.
  - New tokens for a brand palette: `--color-chart-brand-1` to `--color-chart-brand-4`, four shades of the brand that stay apart from each other, and `--color-chart-brand-seq-1` to `--color-chart-brand-seq-7`, the sequential scale in the brand's hue. Nothing draws with them yet. A `palette` prop on the charts will switch a chart to them.

  The sequential and diverging scales stay fixed. CHARTS.md explains the checks under "The palette".

- ff1f490: Chart scale tokens, for charts that colour by value, such as heatmaps and choropleth maps.
  - `--color-chart-seq-1` to `--color-chart-seq-7`: a sequential scale for amounts, least to most. It is one hue, aqua, running away from the surface: pale to dark in light mode, dark to light in dark mode.
  - `--color-chart-div-1` to `--color-chart-div-9`: a diverging scale for values either side of a middle, such as change. Four steps of red run below a grey midpoint, `--color-chart-div-5`, and four of blue above it.
  - Each step stays apart from the next for colour-blind and full-colour readers, and the strong ends clear 3:1 on the chart surface. The palest sequential step still shows on the surface under every neutral and tint strength. The midpoint is a `grey.*` step, so it follows the neutral chosen in the Theme Builder; the hues are fixed and don't follow the brand.
  - `semanticColorMap` carries all sixteen, so the Theme Builder previews and exports them, and `chartPalette.test.ts` holds them to the checks they were chosen by. CHARTS.md explains them under "The scales".

  Nothing in the chart packages draws with them yet, so no theme needs them until a chart that colours by value ships.

### Patch Changes

- 43cce28: The core palette is built lazily enough to tree-shake: an app that imports anything from utils (every library's icon code does) no longer ships all 1,144 palette hexes and their OKLCH conversion. About 6 KB gzip off a typical app.

## 4.1.0

### Minor Changes

- eac425a: APCA as a second contrast standard. `resolveSemanticColors` and `resolveSemanticRefs` take `contrastStandard: "apca"` to hold the colours they derive by contrast (the filled-button label, the primary fill states, the link, and the outline button's hover and press fills) to APCA Lc 60 instead of WCAG 2.x's 4.5:1. At high contrast those roles go to Lc 75 instead of 7:1. WCAG 2.x stays the default and resolves exactly as before. New exports: `apcaContrast`, `apcaLuminance`, `textContrast`, `TEXT_CONTRAST_MIN`, `TEXT_CONTRAST_HIGH` and the `ContrastStandard` type. `pickPrimaryLabel` takes the standard as its third argument and reports the label's APCA `lc` beside its WCAG `ratio`.

  theme.json records the standard in the builder's extension, as `contrastStandard: "apca"`. It is a colour input like the brand shade, so a mode can override it, and `readBaseInputs` and `writeBaseInputs` carry it. A file without the field means WCAG 2.x, and a WCAG theme is written exactly as before.

- 8d35c6a: Chart colour tokens, for the chart packages to come and for anything else that draws data.
  - `--color-chart-1` to `--color-chart-14`: fourteen series colours in a fixed order, in light and dark, the last few including two tinted neutrals. They were chosen so every pair a chart puts side by side stays apart for colour-blind readers and no two slots look alike, and they avoid the status hues and the default brand. Assign them in order and never cycle them.
  - `--color-chart-other`: the grey for series folded into "Other" past the fourteenth.
  - `--color-chart-brand`: a sparkline in the brand colour, at the step a primary button uses, so it follows the brand chosen in the Theme Builder.
  - `--color-chart-grid` and `--color-chart-axis`: gridlines and axis rules.
  - The grey tokens follow the neutral chosen in the Theme Builder, and its exports include all eighteen. `semanticColorMap` carries them, and a new palette test holds the series hues to the checks they were chosen by. CHARTS.md explains the palette.

- 2b047ba: High-contrast colours: `resolveSemanticColors(scheme, { …, contrast: "high" })`, and the same option on `resolveSemanticRefs`.
  - Text, links and status text reach 7:1 on every surface; the labels on primary, outline and destructive fills reach 7:1 on their fills; focus rings, input borders and chart lines reach 4.5:1; every other boundary (dividers, gridlines, status indicators) reaches 3:1.
  - Each colour walks its own ramp from where the standard map puts it, so a high-contrast mode follows the brand and neutral you pick. Surfaces, overlays and the curtain don't move.
  - `CONTRAST_PAIRS` lists every pair and its floor at both levels. The resolver walks by it, and the contrast test checks both levels across every brand, neutral and tint strength.
  - Standard contrast is unchanged: leaving `contrast` out, or passing `"standard"`, resolves exactly as before.

- f6b3af2: Every solid Tag has its own fill token, as caution's does: `--color-status-success-solid`, `--color-status-info-solid`, `--color-status-info-secondary-solid` and `--color-status-error-solid`. At standard contrast each equals its status colour, so nothing a theme shows changes.

  They exist for high contrast. A status colour is also drawn straight onto the page, as Toast's icon and Avatar's dot, and high contrast lightens it in dark mode so it holds 3:1 there. The Tag's light label on that same colour then fell to 4.07:1. Now high contrast darkens the solid fills instead, to 7:1 under the label, in both modes. That also closes the light-mode gap for success, caution and info-secondary Tags, at high contrast only.

  No theme has to define the new tokens. They are listed under `optional` in `token-contract.json`, and a Tag in a theme without them draws its status colour as before.

- 7eba10e: Surfaces retuned to shadcn/ui's contrast, and correct for every neutral.
  - Dark mode: `--color-surface-base` moves from `grey.2400` to `grey.2300`, so the page sits 1.10:1 under the cards (was 1.17:1). `--color-surface-secondary` moves from `grey.2300` to `grey.2100`, one step lighter than the cards, like shadcn's `muted`. Code blocks, table headers and Kbd now lift off a card rather than sinking into it.
  - Light mode: `--color-surface-base` moves from `grey.400` to `grey.200`, a faint page under white cards. Primary and secondary are unchanged.
  - Secondary is now one step toward the text colour from primary in both modes. Every text, focus and chart pair still clears its WCAG floor on all three surfaces, for every brand, neutral and tint strength.
  - Tinted neutrals hold grey's lightness exactly. `generateNeutralRamp` used to darken the light steps by up to 0.02 to fit more chroma, which made a tinted light theme darker than a grey one. It now clamps chroma to the gamut instead, so every neutral produces the same surface contrast. `MAX_LIGHTNESS_GIVE` is now 0 and deprecated.
  - `MIN_NEUTRAL_TINT` drops from 20% to 10% of `MAX_NEUTRAL_TINT` (0.009 to 0.0045), so the Theme Builder's tint strength goes down to 10%, about as quiet as shadcn's zinc and stone.
  - CodeBlock's header rule uses a new `--code-divider` property, a translucent wash, so it stays visible on the new dark secondary.

- b5607b0: The solid caution Tag meets WCAG AA in dark mode. Its label measured 4.31:1 against the caution fill, under the 4.5:1 a 12px label needs. It now sits on a new token, `--color-status-caution-solid`, which is `candlelight.1800` in dark mode (5.76:1) and the same as `--color-status-caution` in light mode.

  `--color-status-caution` itself is unchanged. It is also drawn straight onto dark surfaces, such as Toast's warning icon and border and Avatar's away dot, and a darker step there would have dropped below the 3:1 those need.

  No theme has to define the new token. `token-contract.json` lists it under a new `optional` key, with the token the Tag falls back to, and leaves `tokens` as it was. So a theme exported before this release keeps building with `@ui-organized/react-vite` and keeps passing the CLI's coverage check, at any version of either, and its solid caution Tag keeps the fill it had. Re-export the theme from the Theme Builder to pick up the darker fill.

## 4.0.1

### Patch Changes

- d77dcaa: The outline (tertiary) button's hover and pressed states are readable again in dark mode. Since tokens 3.5.0 / utils 4.0.0 their white label sat on a fill too light for it: 3.45:1 and 2.70:1 on the default mars theme, and below 4.5:1 for every brand and neutral in dark mode, down to 1.15:1 on candlelight.

  The label stays white and the fills get darker. In `variables.css`, dark `--color-interactive-tertiary-hover` moves from `brand.1200` to `brand.1400` and `--color-interactive-tertiary-active` from `brand.1000` to `brand.1500` (5.00:1 and 6.02:1 on mars). Light mode is unchanged.

  `resolveSemanticColors` and `resolveSemanticRefs` now treat those two tokens as fills under `--color-content-light`: each walks darker until that label clears 4.5:1, and each state stays a step darker than the one before. They used to be walked as link text toward the light end of the ramp, which was the cause. Light mode resolves exactly as before for every brand. A Theme Builder bundle you already applied keeps the old dark fills until you export it again and re-apply it with `uiorg theme`.

## 4.0.0

### Major Changes

- e6613d2: **Semantic colour roles now hold WCAG AA for every brand × neutral × mode.** Colour values move in this release **because the old ones failed AA**. If you colour-matched against the previous output, expect differences in the places listed below.

  A new regression test resolves all 572 combinations (26 brands × 11 neutrals × 2 modes) and checks each text, link, button-label and focus pair against its WCAG floor. `pnpm audit:contrast` prints the same audit.

  **`@ui-organized/utils`**
  - `getCoreFamily(name)` now returns the **derived** ramp for neutral families, re-lightened to match grey step for step. The authored tinted neutrals differ from grey by up to 23 L\* mid-ramp, and 19 of 33 dark-mode text pairs failed on them. The authored ramps are still available through the new `getAuthoredFamily(name)`, for palette display.
  - `resolveSemanticColors` / `resolveSemanticRefs` choose three roles by contrast instead of using a fixed step:
    - `--color-interactive-contents` (the filled-button label) is near-black on light brand fills. 13 of 26 brands, including candlelight at 1.99:1, used to get a white label.
    - Primary fill states walk the ramp away from the label when they would fail with it.
    - Link states (`--color-interactive-tertiary-{default,hover,active}`) walk the ramp until they clear 4.5:1 on both surfaces, and stay on distinct steps.
  - An unresolvable ref now **throws** instead of being written into CSS as `"grey.2400"`. `getNeutralPreset()` ramps are 16-step pack presets and are not valid input to the resolver.
  - New exports: `getAuthoredFamily`, `contrastRatio`, `relativeLuminance`, and `pickPrimaryLabel` (the label the resolver puts on a given primary fill, for shade pickers). Both theme builders now judge primary shades by that label, so light brands keep their own 1400 with a dark label instead of being forced to a dark shade.

  **`@ui-organized/tokens`**
  - Default theme: `--color-interactive-primary-active` → `brand.1500` in both modes (the label on the pressed fill was 4.15:1). Light `--color-interactive-tertiary-active` → `brand.1700`. Dark `--color-interactive-tertiary-hover` → `brand.1200` (it was 2.35:1, darker than the page) and dark `-active` → `brand.1000`.
  - `initTheme()` no longer writes to storage on load, and it follows the OS until an explicit `setTheme` or `toggleTheme`. `setTheme("system")` returns to following the OS. A browser reporting `no-preference` now resolves to **light** (it used to resolve to dark). The fallback can be set with `initTheme({ fallback })` or positionally as before.
  - Overlay tokens (`--color-interactive-ui-*`, `-secondary-*`, `-ghost-*`) document their alpha at the point of definition and in the README.

  **Components**
  - Focus rings are drawn with `outline`, not `box-shadow`, in every component. A consumer `box-shadow` no longer erases the focus indicator, and the ring now shows in forced-colors mode.
  - Button hover and press rules are wrapped in `:where()`, so one consumer class restyles every state.
  - New icons for theme toggles: `sun`, `moon` and `monitor`.

- 83201b5: **Icons use your icon library's own names. Nothing is renamed any more.**

  `<Icon name>` and every `icon` prop now take the name the icon library publishes: `x` and `trash-2` in Lucide, `x-mark` and `trash` in Heroicons. The design system's own vocabulary of 62 renamed icons (`close`, `edit`, `alert-circle` and so on) is gone, along with the 62-icon ceiling it put on what you could name.

  Register the icons you use, once, from the library's subpath. Only what you register reaches your bundle:

  ```ts
  import { registerIcons } from "@ui-organized/react/icons/lucide";
  import { ChevronDown, Trash2, X } from "lucide-react";

  registerIcons({ ChevronDown, Trash2, X }); // "chevron-down", "trash-2", "x"
  ```

  The name is read off the export. The few exports whose digits can't be read back unambiguously, such as `ArrowDown01` (`arrow-down-0-1`), are registered by name instead: `registerIcons({ "arrow-down-0-1": ArrowDown01 })`. Passing a component directly (`<Icon name={X} />`) still works and needs no registration.

  **What doesn't change:** the components' own icons, such as a dialog's close button, a select's chevron or an alert's status icon. They come from the subpath import as before and still follow `IconProvider library`, with no registration.

  **What does change when you switch library:** your own names don't translate, because each belongs to the library you took it from. Register the new library's icons and use its names.

  An unregistered name renders nothing and, in development, logs the names that are registered.

  ### Migrating

  Replace each old name with your library's own. The common ones in Lucide (as `lucide-react@0.x` names them):

  | Was                      | Lucide                            |
  | ------------------------ | --------------------------------- |
  | `close`                  | `x`                               |
  | `edit`                   | `pencil`                          |
  | `trash`                  | `trash-2`                         |
  | `refresh`                | `refresh-cw`                      |
  | `undo` / `redo`          | `undo-2` / `redo-2`               |
  | `check-circle`           | `circle-check-big`                |
  | `alert-circle`           | `circle-alert`                    |
  | `alert-triangle`         | `triangle-alert`                  |
  | `loader`                 | `loader-circle`                   |
  | `home`                   | `house`                           |
  | `grid`                   | `grid-2x2`                        |
  | `unlock`                 | `lock-open`                       |
  | `sort-asc` / `sort-desc` | `arrow-up-a-z` / `arrow-down-a-z` |
  | `sort`                   | `list-filter`                     |

  Names such as `check`, `plus`, `search` and `chevron-down` are already Lucide's own and need only registering. For Tabler and Heroicons, use the names on tabler.io and heroicons.com.

  ### Removed
  - `CANONICAL_ICON_NAMES`, `CanonicalIconName`, `ICON_MAP`, `IconLibraryNames` and `resolveIconName` from `@ui-organized/utils`.
  - `resolveIconComponent` from `@ui-organized/core`. `IconSet.outline` and `IconSet.solid` now hold only the components' own icons.

  ### Added
  - `registerIcons` from each `icons/<library>` subpath, and `registerLibraryIcons(library, icons)` from the main entry for setups that pass `icons` explicitly.
  - `IconName` type, and `toNativeName(library, exportName)`, which shows the name an export registers under.
  - React, Vue and Svelte: `Menu`, `ContextMenu`, `Toggle`, `SegmentedControl`, `Breadcrumb`, `TreeView` and `Navigation` `icon` props accept a component as well as a name, as `Button` and `Tag` already did.
  - React: `useIconConfig` is exported.

### Minor Changes

- **Dark mode: the primary and secondary surfaces trade places, and so do the primary and secondary borders.** Light mode is unchanged.

  | Token                       | Was         | Now         |
  | --------------------------- | ----------- | ----------- |
  | `--color-surface-primary`   | `grey.2300` | `grey.2200` |
  | `--color-surface-secondary` | `grey.2200` | `grey.2300` |
  | `--color-border-primary`    | `grey.2100` | `grey.2000` |
  | `--color-border-secondary`  | `grey.2000` | `grey.2100` |

  Dark mode had both pairs the opposite way round from light. In light mode the primary surface is the one furthest from the page, with secondary between them, and the primary border is the stronger hairline. Dark mode now orders them the same way, so a card on `--color-surface-primary` lifts off the page in both modes, and a layout that relies on the difference reads the same after a theme switch. The `semanticColorMap` in `@ui-organized/utils` carries the same change, so themes resolved through `resolveSemanticColors` follow it.

## 3.2.0

### Minor Changes

- b616cc8: Remove build-time and unused packages from the published runtime dependency tree.

  `style-dictionary` is a build-time-only tool and is now a devDependency of `@ui-organized/tokens`; it was previously installed by every consumer of `@ui-organized/react`. Also drops the unused `@ui-organized/schema` dependency from `@ui-organized/utils` and `@ui-organized/react`.

  No API changes. Consumer install drops from ~253 packages to ~96.

## 3.1.0

### Minor Changes

- 980ecf0: Styling updates

### Patch Changes

- 67687e1: Remap the semantic status colors (`success`, `info`, `info-secondary`, `caution`, `error`) to new primitive shades from the theme-builder export, in both the shipped token pipeline and the theme builder's resolver. Dark base now uses the `1700`/`2000`/`300` shade pattern and light uses `1500`/`600`/`2100`; `error-message` is unchanged. The `warning` (cerise) tokens are untouched.
- Updated dependencies [980ecf0]
  - @ui-organized/schema@3.1.0

## 3.0.0

### Major Changes

- 7fa8db2: consolidated text and icon color tokens to content tokens

### Patch Changes

- Updated dependencies [7fa8db2]
  - @ui-organized/schema@3.0.0

## 2.1.0

### Minor Changes

- c7949c8: Code and design parity for additional components

### Patch Changes

- Updated dependencies [c7949c8]
  - @ui-organized/schema@2.1.0

## 2.0.0

### Major Changes

- Released as part of the unified ui-organized 2.0.0 line. Versions are aligned across the `@ui-organized/*` suite for the Ark UI migration; use matching 2.x versions of all `@ui-organized/*` packages together.

### Patch Changes

- Updated dependencies
  - @ui-organized/schema@2.0.0

## 0.1.1

### Patch Changes

- a6391a4: Theme builder fixes, default palette and palette updates, overview details, and Google Analytics integration.
- Updated dependencies [a6391a4]
  - @ui-organized/schema@0.1.1
