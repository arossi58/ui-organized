---
"@ui-organized/tokens": minor
"@ui-organized/cli": minor
---

The Theme Builder's `icons.ts` imports nothing now, so Svelte, Vue and Angular apps can use it as React apps do.

It used to type its export with `import type { IconConfig } from "@ui-organized/react"`. Dropped into a Svelte, Vue or Angular app, that failed svelte-check, vue-tsc and `ng build`. The file now declares its own `ThemeIconConfig` type, with the same fields and the same values.

- **`uiorg theme`** writes `icons.ts` for every library, not only React. The printed provider step imports `iconConfig` from it: spread into React's or Svelte's `IconProvider`, bound field by field on Vue's (`style` is `icon-style` there), or passed to Angular's `provideIconConfig`. A bundle without an `icons.ts` still gets the theme's values printed as props.
- **Older bundles:** an `icons.ts` exported before this change is rewritten into the new form with the same settings when the CLI applies it.
- **`@ui-organized/tokens/theme-document`** exports `iconsModuleSource`, the generator the Theme Builder and the CLI share, with `ThemeIconSettings`, `DEFAULT_ICON_SETTINGS` and `ICON_LIBRARIES`.
