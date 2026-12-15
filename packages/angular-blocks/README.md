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
