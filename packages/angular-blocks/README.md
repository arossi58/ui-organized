# @ui-organized/angular-blocks

Angular blocks for the ui-organized design system: marketing and app sections built from
`@ui-organized/angular`'s components, with the same props and markup as
[`@ui-organized/react-blocks`](../react-blocks). The layout and the stylesheet live in
[`@ui-organized/blocks-core`](../blocks-core); see [BLOCKS.md](../../BLOCKS.md).

```sh
npm install @ui-organized/angular @ui-organized/angular-blocks @ui-organized/tokens
```

Add `@ui-organized/tokens/variables.css`, `@ui-organized/angular/styles.css` and then
`@ui-organized/angular-blocks/styles.css` to `angular.json`'s `styles`.

Expect `ng build` to go over the Angular CLI's default `initial` budget (500 kB
warning, 1 MB error). A new app with the blocks and charts stylesheets and one
chart already fails it, and a test app with thirteen blocks, fourteen charts and
a data table came to about 2 MB. Raise the budget in `angular.json` under
`configurations › production › budgets` to what the Angular starter uses:

```json
"budgets": [
  { "type": "initial", "maximumWarning": "2MB", "maximumError": "2.5MB" }
]
```

Or lazy-load the heavy routes.

## Token contract

`token-contract.json` ships with this package, at
`@ui-organized/angular-blocks/token-contract.json`: every CSS custom property the
block stylesheets read and don't define, generated from them, so it matches the
version you install. A theme must define everything under `tokens`. `optional`
lists the tokens a theme may also define, each with the one a block draws in its
place, and `hooks` the properties a page may set to adjust the blocks. The
components the blocks are built from read the tokens in
`@ui-organized/angular/token-contract.json`.
