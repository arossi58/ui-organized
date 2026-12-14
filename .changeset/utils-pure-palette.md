---
"@ui-organized/utils": patch
---

The core palette is built lazily enough to tree-shake: an app that imports anything from utils (every library's icon code does) no longer ships all 1,144 palette hexes and their OKLCH conversion. About 6 KB gzip off a typical app.
