---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
"@ui-organized/svelte-blocks": minor
"@ui-organized/vue-blocks": minor
"@ui-organized/angular-blocks": minor
---

Six new commerce blocks, in React, Svelte, Vue and Angular: ProductCard, ProductGrid, ProductHeader, CategoryFilters, Cart and Checkout.

- **ProductCard:** a product as one link, stacked or in a row, with its price, rating, badges and a quick-add button.
- **ProductGrid:** cards in a grid or a list, with a sort control, a count and a toolbar slot.
- **ProductHeader:** the top of a product page: a gallery with thumbnails, options as buttons, swatches or a select, a quantity and an add-to-cart form.
- **CategoryFilters:** checkbox, single-choice and range groups with removable chips, shown in a Sheet where there is no room for the panel.
- **Cart:** a drawer or a page of lines with quantities and removal, an order summary and an empty state.
- **Checkout:** sections of fields and choices beside an order summary, with validation and focus on the first invalid control. Payment is a slot: the block never draws a card field.

Money is text. No block formats, adds or converts an amount, and none stores a cart or sends an order: every change is reported through a callback.
