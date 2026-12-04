---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
"@ui-organized/core": minor
---

Blocks: hooks that fit them to a page's own layout. Set `--block-width-sm`, `-md` or `-lg` to redefine a width, `--block-padding-sm`, `-md` or `-lg` to give a Section's padding step one value (or two, start and end) at every width, and `--block-gutter` for the space beside the column. The blocks read them and never declare them, so they apply to everything inside wherever they are set, and unset they change nothing. They are listed in blocks-core's `BLOCK_HOOKS`, and under `hooks` in its `token-contract.json`, apart from the tokens a theme must supply.

core: `deriveContract` takes `{ hooks }`, a pattern for a package's own optional custom properties, which stay out of `required` while every use has a fallback. Its `var()` parsing now reads a fallback that holds another `var()` or a `calc()` to its own closing paren.
