---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`HeaderNav`: the bar across the top of a page, with the brand, the site's links and the actions.

- **It renders a `<header>`**, the page's banner landmark outside `main`. `render` swaps the element, as on every block.
- **`items`** are links straight to a page and groups (`{ label, links, columns }`) that open a panel of links. A link takes the `BlockLink` fields plus a `description` and an `icon` for the panel. Links render through their own `render` or the block's `renderLink`.
- **Where the bar is wide enough** the items are a `NavigationMenu`. **Where it isn't**, they fold behind a menu button into a right-hand `Sheet`, in the bar's order, with each group an accordion section. The `actions` fold with them to the sheet's foot, since a phone's bar seldom fits the brand, two buttons and the menu button. With no `items` there is nothing to fold and the actions stay.
- **`collapseBelow`** (`md` by default, or `lg`) sets where it folds. The fold is CSS alone, a container query on the bar's width, so the server's markup is right at every width.
- **The sheet** opens and closes through `open`, `defaultOpen` and `onOpenChange`. It closes when a link in it is followed, after the link's own handler, and when the bar grows past the fold.
- **Both navs are named "Main"** (`navLabel`), and only one is in the accessibility tree at a time. `menuLabel` ("Open navigation") and `sheetTitle` ("Menu") translate the rest.
- **`sticky`** keeps it at the top as the page scrolls. It always sits over the sections after it, at `--block-header-nav-z-index` (10), so an open panel isn't painted over.
- blocks-core adds `blockHeaderNavStyles` and the `BlockHeaderNavCollapse` type.
