# @ui-organized/vue-blocks

Vue blocks for the ui-organized design system: marketing and app sections built from
`@ui-organized/vue`'s components, with the same props and markup as
[`@ui-organized/react-blocks`](../react-blocks). The layout and the stylesheet live in
[`@ui-organized/blocks-core`](../blocks-core); see [BLOCKS.md](../../BLOCKS.md).

```sh
npm install @ui-organized/vue @ui-organized/vue-blocks @ui-organized/tokens
```

```ts
import "@ui-organized/tokens/variables.css";
import "@ui-organized/vue/styles.css";
import "@ui-organized/vue-blocks/styles.css"; // after the component styles
```

## Token contract

`token-contract.json` ships with this package, at
`@ui-organized/vue-blocks/token-contract.json`: every CSS custom property the
block stylesheets read and don't define, generated from them, so it matches the
version you install. A theme must define everything under `tokens`. `optional`
lists the tokens a theme may also define, each with the one a block draws in its
place, and `hooks` the properties a page may set to adjust the blocks. The
components the blocks are built from read the tokens in
`@ui-organized/vue/token-contract.json`.
