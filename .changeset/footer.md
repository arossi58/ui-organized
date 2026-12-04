---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`Footer`: the foot of a page, with the brand, the site's links and a legal row.

- **It renders a `<footer>`**, the page's footer landmark outside `main`. `render` swaps the element, as on every block.
- **`variant`**: `columns` sets links under headings beside the brand from the md breakpoint, as many columns to a row as fit at 8rem; `simple` sets one row of `links`, level with the brand. It defaults to `columns` when you pass `columns`, and `simple` otherwise.
- **The links are a nav** named "Footer" (`navLabel` renames it), and each column's title is a heading at `headingLevel`, 2 by default. Links are `BlockLink`s, rendered as `link-neutral` Buttons through their own `render` or the block's `renderLink`.
- **`brand`, `tagline` and `newsletter`** fill the column beside the links; `newsletter` is a slot for your own form.
- **The legal row**: `legal` (the copyright line), `legalLinks` and `social` (a slot, such as icon buttons), ruled off under the links and on one line from md.
- blocks-core adds `blockFooterStyles` and the `BlockFooterVariant` type.
