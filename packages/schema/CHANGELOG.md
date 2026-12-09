# @ui-organized/schema

## 4.0.0

### Major Changes

- 87addec: The schemas move to Zod 4, which clears the high-severity zod advisory (GHSA-mrhx-c7xc-m3w5) from every install of the UI libraries. Zod 3 has no fixed release, so `npm audit fix` could not help.
  - **What changes for you:** the exported schemas (`DtcgDocumentSchema`, `ProjectDocumentSchema` and the rest) are Zod 4 schemas, so their TypeScript types and the `ZodError` they report come from Zod 4. Read failures from `error.issues`; Zod 4 has no `error.errors`. Default error messages are worded differently.
  - **What doesn't:** the inferred types (`ProjectDocument`, `ThemeConfig`, `GeneratorRecipe` and the rest) keep exactly the shape they had, and every document that validated before still validates.

## 3.1.1

### Patch Changes

- abddf1f: Deprecated the old theme-config pipeline: `transformConfig`, `buildCss`, `semanticColorTokens` and `componentTokens` in `@ui-organized/tokens`, and `themeConfigSchema` and `validateConfig` in `@ui-organized/schema`. It predates the token contract: its semantic names are retired and its output misses tokens the components read. Since `@ui-organized/react-vite` 3, which builds the Theme Builder's `theme.json`, nothing in the system uses it. Nothing is removed yet; each export goes in its package's next major. To build a theme stylesheet, export one from the Theme Builder or use `@ui-organized/react-vite`.

## 3.1.0

### Minor Changes

- 980ecf0: Styling updates

## 3.0.0

### Major Changes

- 7fa8db2: consolidated text and icon color tokens to content tokens

## 2.1.0

### Minor Changes

- c7949c8: Code and design parity for additional components

## 2.0.0

### Major Changes

- Released as part of the unified ui-organized 2.0.0 line. Versions are aligned across the `@ui-organized/*` suite for the Ark UI migration; use matching 2.x versions of all `@ui-organized/*` packages together.

## 0.1.1

### Patch Changes

- a6391a4: Theme builder fixes, default palette and palette updates, overview details, and Google Analytics integration.
