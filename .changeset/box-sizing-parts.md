---
"@ui-organized/core": patch
"@ui-organized/blocks-core": patch
---

Components no longer depend on your app resetting `box-sizing`. In a page without a global `*, *::before, *::after { box-sizing: border-box }`, a part with a width and a border or padding came out larger than that width: the bordered Accordion, SignaturePad and Calendar's card were 2px wider than their container, a FloatingPanel was 2px wider and taller than the size it drags and resizes by, and a fullscreen Dialog ran 50px past the window. Every such part now sets `box-sizing: border-box` itself, so it renders the same with or without a reset.

Pages with a reset, the docs site included, see no change. In a page without one, some parts get smaller to match what a page with one already showed: Checkbox and Radio controls are 18px rather than 22px, Select and Combobox popups are as wide as their trigger rather than 10px wider, Dialog sizes are their stated width (512px rather than 562px for `md`), Menu and ContextMenu popups start at 180px, ScrollArea's scrollbar is 10px rather than 14px, SignaturePad is its size's height, and Calendar's presets column is 144px. Among the blocks, ComparisonTable's feature column is 240px rather than 288px, BillingOverview's payment icon is 48×32px, ProductHeader's swatches are 32px, and ChatPanel's details column is 16rem.
