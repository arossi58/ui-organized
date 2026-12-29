# @ui-organized/figma-plugin

## 0.2.2

### Patch Changes

- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [80b4d35]
- Updated dependencies [eca40e7]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
- Updated dependencies [85b7d59]
  - @ui-organized/react@6.5.0
  - @ui-organized/tokens@3.8.0
  - @ui-organized/utils@4.2.1

## 0.2.1

### Patch Changes

- Updated dependencies [d3733e6]
- Updated dependencies [451f08e]
- Updated dependencies [2875f23]
- Updated dependencies [ff1f490]
- Updated dependencies [d3733e6]
- Updated dependencies [d3733e6]
- Updated dependencies [90671da]
- Updated dependencies [3409f52]
- Updated dependencies [43cce28]
  - @ui-organized/react@6.4.0
  - @ui-organized/tokens@3.7.0
  - @ui-organized/utils@4.2.0

## 0.2.0

### Minor Changes

- dd85153: Brands in only some colour modes. A theme whose brand comes in Light alone imports no `Globex · Dark` mode, and the picker counts only the modes a theme has. Export reads it back the same way: delete a brand's Dark mode in Semantic and it exports in Light only, with a warning; add one and it exports in Dark too.
- 4744ccf: Themes with mode groups: several brands, a touch density, high contrast, as well as Light and Dark.
  - **One Figma mode per combination.** Semantic gets a mode for each combination of the modes its colors vary by (`Acme · Light`, `Globex · Dark`), and Scale and Typography for the groups that move spacing, radius and type. A Light/Dark theme imports exactly as before.
  - **Choose the modes to import.** A theme with mode groups shows each group's modes with a checkbox and the Figma modes each collection would get.
  - **Plan limits are reported, not overwritten.** On a plan that allows fewer modes, Dark used to be written over Light. The import now adds modes in order, the default first, stops at the limit, and lists what it skipped.
  - **Mode ids survive re-imports.** The plugin records which Figma mode is which combination, so frames pinned to a mode stay pinned, and a collection that starts varying by brand renames `Light` to `Acme · Light` instead of replacing it.
  - **Export keeps the modes.** Each Figma mode maps back to its combination, and a mode you add yourself (`High contrast` beside Light and Dark) exports as a new mode.
  - **The layout constants (`dimension/*`) are imported** into Scale. The preview listed them before, but the import never wrote them.

### Patch Changes

- Updated dependencies [eac425a]
- Updated dependencies [92e258a]
- Updated dependencies [3336b5f]
- Updated dependencies [cd991ea]
- Updated dependencies [00c722e]
- Updated dependencies [dd85153]
- Updated dependencies [91e5fce]
- Updated dependencies [65969f9]
- Updated dependencies [8d35c6a]
- Updated dependencies [c983572]
- Updated dependencies [952ca8b]
- Updated dependencies [2d5567e]
- Updated dependencies [6571dc8]
- Updated dependencies [3c85868]
- Updated dependencies [55d26ed]
- Updated dependencies [2d06d12]
- Updated dependencies [721d19e]
- Updated dependencies [b50eb13]
- Updated dependencies [bca0cda]
- Updated dependencies [5d101f4]
- Updated dependencies [8d3f6cb]
- Updated dependencies [fe36c60]
- Updated dependencies [7538cc7]
- Updated dependencies [b50eb13]
- Updated dependencies [2b047ba]
- Updated dependencies [1c30557]
- Updated dependencies [7766c5f]
- Updated dependencies [77cc282]
- Updated dependencies [e8e642b]
- Updated dependencies [8f00213]
- Updated dependencies [dcfc002]
- Updated dependencies [480a80a]
- Updated dependencies [3d49df0]
- Updated dependencies [8952a22]
- Updated dependencies [2301365]
- Updated dependencies [9c526b5]
- Updated dependencies [42a6fbb]
- Updated dependencies [d8cdd55]
- Updated dependencies [de72082]
- Updated dependencies [67a26fb]
- Updated dependencies [075b3d8]
- Updated dependencies [112678d]
- Updated dependencies [b7a3c26]
- Updated dependencies [f6b3af2]
- Updated dependencies [7eba10e]
- Updated dependencies [952eab2]
- Updated dependencies [59254b0]
- Updated dependencies [b5607b0]
- Updated dependencies [69ded75]
- Updated dependencies [a3e4212]
- Updated dependencies [61d98cd]
- Updated dependencies [f4c4b2d]
- Updated dependencies [c45c0f6]
- Updated dependencies [55aba20]
- Updated dependencies [62a52d0]
- Updated dependencies [55aba20]
- Updated dependencies [5316c79]
- Updated dependencies [54ca8be]
- Updated dependencies [7bb55ed]
  - @ui-organized/utils@4.1.0
  - @ui-organized/tokens@3.6.0
  - @ui-organized/react@6.3.0

## 0.1.12

### Patch Changes

- Updated dependencies [c7fe12f]
- Updated dependencies [d77dcaa]
- Updated dependencies [abddf1f]
  - @ui-organized/react@6.2.0
  - @ui-organized/tokens@3.5.1
  - @ui-organized/utils@4.0.1

## 0.1.11

### Patch Changes

- @ui-organized/react@6.1.0

## 0.1.10

### Patch Changes

- Updated dependencies [e6613d2]
- Updated dependencies [4bfb23a]
- Updated dependencies
- Updated dependencies [83201b5]
- Updated dependencies [978fa2f]
- Updated dependencies [93991ae]
- Updated dependencies
- Updated dependencies
- Updated dependencies [6eb40a7]
- Updated dependencies [83201b5]
- Updated dependencies [2a6ea22]
- Updated dependencies [63cc837]
  - @ui-organized/utils@4.0.0
  - @ui-organized/tokens@3.5.0
  - @ui-organized/react@6.0.0

## 0.1.9

### Patch Changes

- Updated dependencies [eea54c1]
  - @ui-organized/tokens@3.4.0
  - @ui-organized/react@5.1.0

## 0.1.8

### Patch Changes

- Updated dependencies [a013962]
  - @ui-organized/react@5.0.1

## 0.1.7

### Patch Changes

- Updated dependencies [92af28d]
  - @ui-organized/react@5.0.0

## 0.1.6

### Patch Changes

- Updated dependencies [7b759c8]
- Updated dependencies [7b759c8]
  - @ui-organized/tokens@3.3.0
  - @ui-organized/react@4.2.0

## 0.1.5

### Patch Changes

- Updated dependencies [b616cc8]
  - @ui-organized/tokens@3.2.0
  - @ui-organized/utils@3.2.0
  - @ui-organized/react@4.1.0

## 0.1.4

### Patch Changes

- Updated dependencies [67687e1]
- Updated dependencies [67687e1]
- Updated dependencies [af36060]
- Updated dependencies [a8e3b99]
- Updated dependencies [980ecf0]
- Updated dependencies [67687e1]
- Updated dependencies [e3030d7]
- Updated dependencies [67687e1]
- Updated dependencies [af36060]
- Updated dependencies [af36060]
- Updated dependencies [af36060]
- Updated dependencies [67687e1]
- Updated dependencies [67687e1]
- Updated dependencies [67687e1]
  - @ui-organized/react@4.0.0
  - @ui-organized/tokens@3.1.0
  - @ui-organized/utils@3.1.0

## 0.1.3

### Patch Changes

- Updated dependencies [7fa8db2]
  - @ui-organized/tokens@3.0.0
  - @ui-organized/react@3.0.0
  - @ui-organized/utils@3.0.0

## 0.1.2

### Patch Changes

- Updated dependencies [c7949c8]
  - @ui-organized/react@2.1.0
  - @ui-organized/tokens@2.1.0
  - @ui-organized/utils@2.1.0

## 0.1.1

### Patch Changes

- Updated dependencies [a6391a4]
  - @ui-organized/react@0.1.1
  - @ui-organized/tokens@0.1.1
  - @ui-organized/utils@0.1.1
