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

## Slots

Where a React block takes content as a prop, the Vue block takes it in a slot of the same
name. A multi-word slot answers to both spellings: `#plan-actions`, as the block's template
writes it, and React's `#planActions`.

```vue
<BillingOverview :plan="plan">
  <template #planActions><Button intent="secondary">Change plan</Button></template>
</BillingOverview>
```

Vue drops a slot a component doesn't have without a word, so in a development build a block
warns, once, about a slot it doesn't take, and names the ones it does.

## Token contract

`token-contract.json` ships with this package, at
`@ui-organized/vue-blocks/token-contract.json`: every CSS custom property the
block stylesheets read and don't define, generated from them, so it matches the
version you install. A theme must define everything under `tokens`. `optional`
lists the tokens a theme may also define, each with the one a block draws in its
place, and `hooks` the properties a page may set to adjust the blocks. The
components the blocks are built from read the tokens in
`@ui-organized/vue/token-contract.json`.
