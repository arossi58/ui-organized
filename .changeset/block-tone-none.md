---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

Blocks: `tone="none"`. Every block's `tone` now takes `none`, which paints no surface, so the block sits on whatever the page paints behind it: its own background colour, an image or a pattern. The text and controls keep the page's colours, as with `default`, so the page's background has to give them the contrast a surface would. blocks-core's `BlockTone` and `blockSectionStyles` gain the value (`block-section--none`).
