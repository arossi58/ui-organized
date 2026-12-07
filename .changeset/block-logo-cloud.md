---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`LogoCloud`: the names a product is known by, as a row of logos under or beside a line that says who they are.

- **`logos`** are `{ id?, name, logo, href? }`. `name` is the logo's accessible name: each is drawn as a picture with that name, so an SVG or image inside needs no text of its own. A logo with `href` (or `render`) becomes a link, as a block's other links do.
- **`variant`**: `grid` (the default) sets the logos in equal cells that wrap, two across, then three from 30rem, then `columns` from 45rem. Left unset, `columns` is the count up to six, or whichever of six, five or four leaves the fullest last row. `marquee` scrolls them in one row through the library's Marquee, whose edges fade into the band's own surface, and which pauses on hover. Logos in a marquee are never links: a moving target is hard to hit, and the copies Marquee draws to fill the row can't hold focus.
- **`align`**: `center` (the default) centres the title over the logos. `start` starts it at the edge and, once there is 45rem of room, moves it beside them.
- **`title`** is optional. With one, it names the section; without one, give the section an `aria-label`.
- blocks-core adds `blockLogoCloudStyles`, `logoCloudColumns` and the `BlockLogoCloudVariant` and `BlockLogoCloudColumns` types. Its token contract gains `--color-content-tertiary`, which core already supplies.
