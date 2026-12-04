---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

Marketing blocks, as two new packages in the 6.x lockstep. They start with the layout every block is built on.

- **`@ui-organized/blocks-core`** holds the framework-free half: the `block-` class contract, `BLOCK_BREAKPOINTS` and `BLOCK_WIDTHS`, and the whole stylesheet. Its token contract asks a theme for nothing that `@ui-organized/core` doesn't already.
- **`@ui-organized/react-blocks`** has three components:
  - **`Section`** is a full-width band with a surface (`tone`: `default`, `subtle` or `inverse`), vertical `padding` and a centred column of a set `width`. `tone="inverse"` takes the page's other mode through the `data-tone="inverse"` rules every theme now carries.
  - **`Container`** is the centred column on its own.
  - **`Grid`** has one to four equal columns.
- **Layout responds to the container, never the viewport.** A Section and a Container are size containers, and the layout steps up at 30, 45 and 60rem of their width. So a block in a narrow preview frame or a sidebar takes its narrow layout whatever the window's size.
- **Every root forwards its ref and takes a `render` element**, such as `<footer />` or `<ul />`, to change its host.
- **One stylesheet import:** `@ui-organized/react-blocks/styles`, after the component styles. `@ui-organized/react` is a peer.
