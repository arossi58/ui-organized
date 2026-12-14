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

A page with many blocks, or blocks beside charts, can pass the Angular CLI's default
`initial` budget (500 kB warning, 1 MB error): a test app with thirteen blocks,
fourteen charts and a data table came to about 2 MB. Lazy-load the heavy routes, or
raise the budget in `angular.json` under `configurations › production › budgets`.
