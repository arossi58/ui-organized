---
"@ui-organized/blocks-core": minor
---

`BlockLinkData`, `BlockFeatureItemData`, `BlockMetricItemData` and `BlockFooterColumnData`: the link, feature, number and footer column shapes every blocks adapter takes, with text as strings. Each adapter extends them with its own slot fields, and react-blocks' own types widen the text to `ReactNode`, so data written to these shapes is valid in every framework.
