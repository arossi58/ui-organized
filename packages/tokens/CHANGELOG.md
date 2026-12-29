# @ui-organized/tokens

## 3.8.0

### Minor Changes

- eca40e7: Every stylesheet the library ships now sits in one cascade layer, `ui-organized`, so your own CSS always beats it (#225). That covers the components, the table, charts and blocks, and `@ui-organized/tokens/variables.css`. CSS outside any layer outranks every layer, so your theme and your own rules win over the library's whatever their specificity and wherever they load. This includes a component stylesheet that Vue or Svelte loads later in a lazy route's CSS chunk, which used to override your styles. A theme now also beats `variables.css` if it's imported before it. Inside the layer the library's own rules cascade as before, so nothing renders differently.

  **Check your page-wide resets.** A reset outside any layer now beats the components' own styles too: `a { color: inherit }` would take the colour off every link-styled component, and Tailwind 3's preflight would take off their borders and button styles. Put the reset in a layer ordered before the library's, and declare that order before any stylesheet loads:

  ```css
  @layer reset, ui-organized;

  @layer reset {
    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }
  }
  ```

  With Tailwind 4, declare `@layer theme, base, ui-organized, components, utilities;` first, so its preflight sits below the library and its utilities above it.

  Two internal `box-sizing: content-box` rules are now `!important`, because a layered `!important` still outranks an unlayered rule. The first is blocks' Container, whose column keeps its gutter outside its width. The second is Switch's track in forced-colors mode. A bare `* { box-sizing: border-box }` therefore changes nothing even outside a layer. Three chart rules are `!important` for the same reason, because Unovis injects its own CSS outside any layer: the Sankey's stepped-back and picked-out flows, and the outline of a series set back from its legend. Angular's `overlay.css` stays outside the layer, because its rule has to beat the CDK's own; keep it after `overlay-prebuilt.css`.

### Patch Changes

- 85b7d59: In dark mode, error text and the red label of a destructive Menu or ContextMenu item, ghost destructive Button and Chip now reach 4.5:1 on every surface. Both tokens, `--color-status-error-message` and `--color-interactive-destructive-default-ghost`, move to `crimson.900` (#ff5e54) in dark mode. Before, Attachment's error text stood at 2.63:1 on the page and a Menu's Delete item at 4.32:1. Light mode is unchanged. The contrast test now holds both pairs at AA for every brand and neutral, not only in high contrast.

  The token stylesheet and every Theme Builder export now set `color-scheme` with each mode (`dark` on the default `:root`, `light` or `dark` on each `[data-theme]` block and inverse section). Scrollbars, form controls, autofill and native date pickers follow the theme, where before they stayed light on a dark page. The starters' `src/theme/` files carry both changes.

  LinkPage's link details are no longer faded to 80%. Faded, they fell under 4.5:1 on any brand whose button label stands below about 5.9:1 on its fill.

  Light-mode Tags with emphasis still fall short of 4.5:1. That gap is in the palette and is not changed here.

- Updated dependencies [85b7d59]
  - @ui-organized/utils@4.2.1

## 3.7.0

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

- 90671da: The Theme Builder's `icons.ts` imports nothing now, so Svelte, Vue and Angular apps can use it as React apps do.

  It used to type its export with `import type { IconConfig } from "@ui-organized/react"`. Dropped into a Svelte, Vue or Angular app, that failed svelte-check, vue-tsc and `ng build`. The file now declares its own `ThemeIconConfig` type, with the same fields and the same values.
  - **`uiorg theme`** writes `icons.ts` for every library, not only React. The printed provider step imports `iconConfig` from it: spread into React's or Svelte's `IconProvider`, bound field by field on Vue's (`style` is `icon-style` there), or passed to Angular's `provideIconConfig`. A bundle without an `icons.ts` still gets the theme's values printed as props.
  - **Older bundles:** an `icons.ts` exported before this change is rewritten into the new form with the same settings when the CLI applies it.
  - **`@ui-organized/tokens/theme-document`** exports `iconsModuleSource`, the generator the Theme Builder and the CLI share, with `ThemeIconSettings`, `DEFAULT_ICON_SETTINGS` and `ICON_LIBRARIES`.

### Patch Changes

- Updated dependencies [2875f23]
- Updated dependencies [ff1f490]
- Updated dependencies [43cce28]
  - @ui-organized/utils@4.2.0

## 3.6.0

### Minor Changes

- eac425a: APCA as a second contrast standard. `resolveSemanticColors` and `resolveSemanticRefs` take `contrastStandard: "apca"` to hold the colours they derive by contrast (the filled-button label, the primary fill states, the link, and the outline button's hover and press fills) to APCA Lc 60 instead of WCAG 2.x's 4.5:1. At high contrast those roles go to Lc 75 instead of 7:1. WCAG 2.x stays the default and resolves exactly as before. New exports: `apcaContrast`, `apcaLuminance`, `textContrast`, `TEXT_CONTRAST_MIN`, `TEXT_CONTRAST_HIGH` and the `ContrastStandard` type. `pickPrimaryLabel` takes the standard as its third argument and reports the label's APCA `lc` beside its WCAG `ratio`.

  theme.json records the standard in the builder's extension, as `contrastStandard: "apca"`. It is a colour input like the brand shade, so a mode can override it, and `readBaseInputs` and `writeBaseInputs` carry it. A file without the field means WCAG 2.x, and a WCAG theme is written exactly as before.

- dd85153: A brand can come in only some colour modes. A mode of any group but Color can list the colour modes it comes in (`colorModes: ["light"]` in theme.json), and a combination it leaves out has no values in theme.json and no mode in Figma, rather than a copy nobody designed.
  - **The stylesheet never breaks.** A page that asks for a combination a brand lacks gets that brand's nearest colour mode: the same scheme first, then the same contrast. Globex in Light only answers `data-brand="globex" data-theme="dark"` with its Light, inverse sections included.
  - **`@ui-organized/tokens/theme-document`** adds `availableColorModes`, `isAvailable`, `resolveSelection` and `everyCombination`. `combinations`, `combinationCount`, `nestByDeps` and the per-combination coverage check skip combinations a brand lacks, so the CLI's and `@ui-organized/react-vite`'s checks only ask for the combinations a theme has.
  - **The reader checks the lists:** every id has to be a colour mode, the default combination has to be one, every combination of the other groups has to share a colour mode, and a category that varies by colour mode has to vary by the brand group too. Values for a combination a brand lacks are an error.
  - **Choosing modes** (`filter`, `uiorg theme --modes`) narrows the colour modes to those a folded-away brand comes in, and refuses a choice that leaves a brand with none.

- 8d35c6a: Chart colour tokens, for the chart packages to come and for anything else that draws data.
  - `--color-chart-1` to `--color-chart-14`: fourteen series colours in a fixed order, in light and dark, the last few including two tinted neutrals. They were chosen so every pair a chart puts side by side stays apart for colour-blind readers and no two slots look alike, and they avoid the status hues and the default brand. Assign them in order and never cycle them.
  - `--color-chart-other`: the grey for series folded into "Other" past the fourteenth.
  - `--color-chart-brand`: a sparkline in the brand colour, at the step a primary button uses, so it follows the brand chosen in the Theme Builder.
  - `--color-chart-grid` and `--color-chart-axis`: gridlines and axis rules.
  - The grey tokens follow the neutral chosen in the Theme Builder, and its exports include all eighteen. `semanticColorMap` carries them, and a new palette test holds the series hues to the checks they were chosen by. CHARTS.md explains the palette.

- b50eb13: Text is a step heavier. Each weight token moves up one step, for headings and body alike:

  | Token                      | Was | Now |
  | -------------------------- | --- | --- |
  | `--type-weight-*-default`  | 400 | 500 |
  | `--type-weight-*-emphasis` | 500 | 600 |
  | `--type-weight-*-strong`   | 600 | 700 |
  | `--type-weight-*-heavy`    | 700 | 800 |

  `typeWeightTokens` changes with them, so the Theme Builder's starting theme and its exports (`theme.css`, `theme.json`, `fonts.ts`) carry the new values, and the Google Fonts link they print asks for Inter at `500;600;700;800`. If you load Inter yourself, add weight 800 and drop 400 unless you use it elsewhere; a weight the page doesn't load is synthesised by the browser. A theme exported from the builder keeps the weights it was exported with.

- 7766c5f: Inverse sections: `data-tone="inverse"` gives an element the opposite of the page's mode, such as a dark band on a light page, with no JavaScript.
  - **Every theme stylesheet carries the rules.** `variables.css`, the Theme Builder's `theme.css`, the `@ui-organized/react-vite` plugin and `@ui-organized/export`'s CSS each add one block per mode after their mode blocks. It holds `color-scheme` and that mode's full colour map, under `:where(:root[data-theme="<other>"]) [data-tone="inverse"]`. The blocks weigh the same as `[data-theme]`, so a theme loaded after the tokens overrides their inverse rules by order, as it overrides their modes. A `system` theme adds a last block for a dark OS preference.
  - **The mode blocks themselves are unchanged**, so tools that look them up by selector still find them.
  - **Tone resolves against `<html>`'s `data-theme`** and doesn't nest. An element that sets `data-theme` itself keeps that mode inside an inverse section.
  - **`@ui-organized/tokens` exports the selector helpers:** `INVERSE_TONE`, `inverseToneSelector`, `inverseToneBlock`, `inverseToneBlocks`, `modeOverrideSelector` and `oppositeMode`. `modeOverrideSelector` is for a stylesheet that overrides a few colours per mode on top of a theme, such as a live brand.
  - **`@ui-organized/export`** adds the inverse blocks only when the document has both modes.
  - **The CLI warns** when a two-mode `theme.css` has no inverse rules, which means it was exported before them. Re-export it from the Theme Builder.

- 67a26fb: `setMode(group, mode)`, `getMode(group)` and `initModes()`: switch a theme's mode groups at runtime, one attribute per group on `<html>`.
  - `setMode("brand", "globex")` sets `data-brand="globex"` and remembers the choice (`localStorage` key `ds-mode:brand`); `initModes()` restores every remembered group on the next visit.
  - `setMode("density", null)` removes the attribute and forgets the choice, so the stylesheet decides: its default, or the mode a media query picks, with no script listening.
  - The colour group is `theme`: `setMode("theme", "dark")` is `setTheme("dark")`, and its choice is still stored as `ds-theme`. `initTheme` and `setTheme("system")` keep following the OS as before.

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

- 61d98cd: `@ui-organized/tokens/theme-document`: one reader for a Theme Builder `theme.json` and one writer for its stylesheet.
  - `readThemeDocument(json)` reads a theme into its modes and the CSS custom properties each one declares. `themeModelToCss(model)` and `themeDocumentToCss(json)` write the stylesheet: `:root`, the `[data-theme]` blocks, the system-preference fallback and the inverse-section rules.
  - The Theme Builder's `theme.css` export and `@ui-organized/react-vite` now both write their stylesheet with it, so the two can no longer disagree. Neither output changes: a theme exports and builds byte for byte as before.
  - The subpath is pure and DOM-free, so the CLI and the Figma plugin can read themes the same way. It is the groundwork for themes with more than two modes.

- f4c4b2d: Themes with mode groups: one theme.json can now carry several brands, densities and colour modes (high contrast included), and every route from it to CSS reads them.
  - **Mode groups.** A theme declares independent groups, such as Brand (Acme, Globex), Density (Default, Mobile) and Color (Light, Dark, High contrast), each switched by its own attribute: `data-brand`, `data-density`, `data-theme`. Set them on `<html>`, or on any element for that part of the page. A mode can also follow a media query, such as `(prefers-contrast: more)` or `(pointer: coarse)`, when the page sets no attribute.
  - **theme.json format 2.** `$extensions["com.ui-organized.theme-builder"]` gains `version: 2`, `modeGroups` and `tokenModes`, and a category that varies by groups nests one level per group (`color.globex.dark.surface.base`). A theme with only Light and Dark is still written, and read, exactly as before.
  - **`@ui-organized/tokens/theme-document`** reads format 2 (`readThemeDocument(json, { defaults, filter })`), writes its stylesheet, and adds `filterDocument` (keep some modes), `mergeThemeDocuments` (several themes become modes of one), `missingPerCombination`, `themeFontsFromDocument`, `modeSwitchSnippet` and `rebaseModes` (make another mode a group's default, every combination's values unchanged).
  - **The stylesheet** puts the default combination on `:root`. A category that varies by one group keeps the Light/Dark layout. One that varies by several gets a block per combination, whose selectors find the right combination for any element that sets one of the attributes, however the others are set; this needs browsers from 2021 on (complex `:is()` and `:not()`). Inverse sections (`data-tone="inverse"`) keep working inside any brand.
  - **`@ui-organized/react-vite`** builds themes with mode groups, takes a `defaults` option (`themePlugin({ defaults: { brand: "globex" } })`), and checks the token contract for each combination of modes rather than for all of them together. A theme whose dark mode lacks a token its light mode declares now fails the build and names the mode, where before it built and rendered that token in light.

### Patch Changes

- Updated dependencies [eac425a]
- Updated dependencies [8d35c6a]
- Updated dependencies [2b047ba]
- Updated dependencies [f6b3af2]
- Updated dependencies [7eba10e]
- Updated dependencies [b5607b0]
- Updated dependencies [87addec]
  - @ui-organized/utils@4.1.0
  - @ui-organized/schema@4.0.0

## 3.5.1

### Patch Changes

- d77dcaa: The outline (tertiary) button's hover and pressed states are readable again in dark mode. Since tokens 3.5.0 / utils 4.0.0 their white label sat on a fill too light for it: 3.45:1 and 2.70:1 on the default mars theme, and below 4.5:1 for every brand and neutral in dark mode, down to 1.15:1 on candlelight.

  The label stays white and the fills get darker. In `variables.css`, dark `--color-interactive-tertiary-hover` moves from `brand.1200` to `brand.1400` and `--color-interactive-tertiary-active` from `brand.1000` to `brand.1500` (5.00:1 and 6.02:1 on mars). Light mode is unchanged.

  `resolveSemanticColors` and `resolveSemanticRefs` now treat those two tokens as fills under `--color-content-light`: each walks darker until that label clears 4.5:1, and each state stays a step darker than the one before. They used to be walked as link text toward the light end of the ramp, which was the cause. Light mode resolves exactly as before for every brand. A Theme Builder bundle you already applied keeps the old dark fills until you export it again and re-apply it with `uiorg theme`.

- abddf1f: Deprecated the old theme-config pipeline: `transformConfig`, `buildCss`, `semanticColorTokens` and `componentTokens` in `@ui-organized/tokens`, and `themeConfigSchema` and `validateConfig` in `@ui-organized/schema`. It predates the token contract: its semantic names are retired and its output misses tokens the components read. Since `@ui-organized/react-vite` 3, which builds the Theme Builder's `theme.json`, nothing in the system uses it. Nothing is removed yet; each export goes in its package's next major. To build a theme stylesheet, export one from the Theme Builder or use `@ui-organized/react-vite`.
- Updated dependencies [d77dcaa]
- Updated dependencies [abddf1f]
  - @ui-organized/utils@4.0.1
  - @ui-organized/schema@3.1.1

## 3.5.0

### Minor Changes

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

- **Dark mode: the primary and secondary surfaces trade places, and so do the primary and secondary borders.** Light mode is unchanged.

  | Token                       | Was         | Now         |
  | --------------------------- | ----------- | ----------- |
  | `--color-surface-primary`   | `grey.2300` | `grey.2200` |
  | `--color-surface-secondary` | `grey.2200` | `grey.2300` |
  | `--color-border-primary`    | `grey.2100` | `grey.2000` |
  | `--color-border-secondary`  | `grey.2000` | `grey.2100` |

  Dark mode had both pairs the opposite way round from light. In light mode the primary surface is the one furthest from the page, with secondary between them, and the primary border is the stronger hairline. Dark mode now orders them the same way, so a card on `--color-surface-primary` lifts off the page in both modes, and a layout that relies on the difference reads the same after a theme switch. The `semanticColorMap` in `@ui-organized/utils` carries the same change, so themes resolved through `resolveSemanticColors` follow it.

### Patch Changes

- Updated dependencies [e6613d2]
- Updated dependencies
- Updated dependencies [83201b5]
  - @ui-organized/utils@4.0.0

## 3.4.0

### Minor Changes

- eea54c1: Fix: every popper-positioned overlay computed `z-index: auto`. The whole `--z-index-*` scale was dead code for seven components, and a dropdown opened inside a `<Dialog>` rendered behind it.

  `@zag-js/popper` owns the positioner's stacking. It writes an inline `z-index: var(--z-index)` onto the positioner, then fills that variable by reading the popup:

  ```js
  // @zag-js/popper — get-placement.mjs
  floating.style.setProperty("--z-index", getComputedStyle(contentEl).zIndex);
  ```

  So the contract is _style the popup, the positioner inherits_. This package styled the positioner:

  ```css
  .select-positioner {
    z-index: var(--z-index-popover, 1000);
  } /* never applied */
  ```

  zag read `.select-popup`, which declared no `z-index`, hoisted `auto`, and its own inline style outranked the stylesheet rule. Nothing threw and the rule was right there in devtools — the only symptom was an overlay losing to a dialog. zag latches the read after the first open, so it never self-corrects on a later render either.

  The declaration moved to the popup in all eight affected components: `Select`, `Combobox`, `Menu`, `ContextMenu`, `Popover`, `HoverCard`, `Tooltip` and the date pickers' popover. `Dialog`, `Sheet` and `Toast` were never popper-positioned and were already correct — which is exactly why a dropdown-in-a-dialog was the case that surfaced this.

  **The stacking scale is reordered: anchored surfaces now outrank modal ones.**

  | Token               | Was    | Now    |
  | ------------------- | ------ | ------ |
  | `--z-index-dialog`  | `1100` | `1100` |
  | `--z-index-popover` | `1000` | `1200` |
  | `--z-index-tooltip` | `1200` | `1300` |
  | `--z-index-toast`   | `1300` | `1400` |

  Ranking popovers _below_ dialogs never described a real arrangement. An anchored surface is always spawned from something, and that something is often a dialog, so it has to paint over its own host. The previous order only looked correct because the values were inert.

  **If you layer your own overlays against these tokens, re-check them** — a fixed header at `1150` that used to clear every menu no longer does. Reference the tokens rather than the literals; both packages export the scale (`zIndexTokens`, `globalConstantVars()`).

  **If you patched this in app CSS**, the `!important` block on `[data-scope]` positioners was the only lever available — no component exposes a `zIndex` prop, and these elements portal to `document.body`, so there is no ancestor to scope to. It can be deleted. Leaving it in place is harmless; it just wins redundantly.

  **New regression gate:** `overlayStacking.test.ts` derives the popper-backed positioners from the rendered TSX and fails if any of them declares `z-index`, if any popup omits it, or if the tier order stops putting anchored surfaces above modal ones. A new anchored component has to be declared in it rather than silently inheriting the bug. The token-contract deriver now strips CSS comments too — prose that quotes `var(--z-index)` was otherwise entering the contract as a token every theme had to ship.

## 3.3.0

### Minor Changes

- 7b759c8: Fix theming setup: a generated theme is now complete by construction, and the library degrades gracefully when one isn't.

  **`@ui-organized/react`**
  - `@ui-organized/react/styles.css` now resolves. It was never an exports subpath, so the spelling most people type — and the one the Theme Builder's own instructions shipped — failed the build on the first line. Both `/styles` and `/styles.css` are exported, and both carry TypeScript types, so consumers no longer need a `declare module` shim.
  - Component styles reference the non-themeable layout constants with fallbacks (`var(--z-index-popover, 1000)`, `var(--dimension-06, 240px)`). A theme that omits them used to fail silently — green build, clean console, sidebar shrunk to fit its content and every portalled overlay stacking on DOM order alone.
  - Ships `token-contract.json`, importable as `@ui-organized/react/token-contract.json`: the generated list of all 122 custom properties the components consume but don't define. Derived from the component CSS, so it can't drift from the library — use it to check a theme is complete.

  **`@ui-organized/tokens`**
  - New typed exports `dimensionTokens`, `zIndexTokens` and `globalConstantVars()`. The z-index scale used to be a string literal appended to `variables.css` after the build, which made it unimportable — and that is precisely why theme generators dropped it. It is now a DTCG source file like every other token.

  **`@ui-organized/export`**
  - `exportCss` backfills the layout constants for any document that doesn't define them. A document that does keeps its own values.

## 3.2.0

### Minor Changes

- b616cc8: Remove build-time and unused packages from the published runtime dependency tree.

  `style-dictionary` is a build-time-only tool and is now a devDependency of `@ui-organized/tokens`; it was previously installed by every consumer of `@ui-organized/react`. Also drops the unused `@ui-organized/schema` dependency from `@ui-organized/utils` and `@ui-organized/react`.

  No API changes. Consumer install drops from ~253 packages to ~96.

### Patch Changes

- Updated dependencies [b616cc8]
  - @ui-organized/utils@3.2.0

## 3.1.0

### Minor Changes

- 980ecf0: Styling updates

### Patch Changes

- 67687e1: Remap the semantic status colors (`success`, `info`, `info-secondary`, `caution`, `error`) to new primitive shades from the theme-builder export, in both the shipped token pipeline and the theme builder's resolver. Dark base now uses the `1700`/`2000`/`300` shade pattern and light uses `1500`/`600`/`2100`; `error-message` is unchanged. The `warning` (cerise) tokens are untouched.
- Updated dependencies [980ecf0]
- Updated dependencies [67687e1]
  - @ui-organized/schema@3.1.0
  - @ui-organized/utils@3.1.0

## 3.0.0

### Major Changes

- 7fa8db2: consolidated text and icon color tokens to content tokens

### Patch Changes

- Updated dependencies [7fa8db2]
  - @ui-organized/schema@3.0.0
  - @ui-organized/utils@3.0.0

## 2.1.0

### Minor Changes

- c7949c8: Code and design parity for additional components

### Patch Changes

- Updated dependencies [c7949c8]
  - @ui-organized/schema@2.1.0
  - @ui-organized/utils@2.1.0

## 2.0.0

### Major Changes

- Released as part of the unified ui-organized 2.0.0 line. Versions are aligned across the `@ui-organized/*` suite for the Ark UI migration; use matching 2.x versions of all `@ui-organized/*` packages together.

### Patch Changes

- Updated dependencies
  - @ui-organized/schema@2.0.0
  - @ui-organized/utils@2.0.0

## 0.1.1

### Patch Changes

- a6391a4: Theme builder fixes, default palette and palette updates, overview details, and Google Analytics integration.
- Updated dependencies [a6391a4]
  - @ui-organized/schema@0.1.1
  - @ui-organized/utils@0.1.1
