---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`FeatureGrid`: a heading over a grid of features.

- **`items`** are typed: a `title`, and an optional `description`, `icon` (drawn in a FeaturedIcon), `media`, `action` (a `BlockLink`) and `span`.
- **`variant`**: `plain` sets each feature on the section; `cards` puts each in a Card, one height per row, with the links level at the foot; `bento` uses Cards that span columns (`span.columns`, 2 to 4) and rows (`span.rows: 2`).
- **Spans never reorder.** A span is clamped to `columns`, and to 2 while the grid shows two columns, and rows span only once the grid shows all its columns, so a narrow bento is a plain list in the same order.
- **`columns`** (2, 3 or 4, default 3) steps down with the section, as Grid does. `align` centres the heading and the features.
- **The features are a list**, and each title is a heading one level below the section's. The section is named by its title.
- **`footer`** goes under the grid, usually a SectionFooter. `renderLink` renders item actions without their own `render`.
- blocks-core adds `blockFeatureGridStyles` and `featureSpanClass()`.
