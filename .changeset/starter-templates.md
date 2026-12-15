---
"@ui-organized/cli": minor
---

Adds `renderTemplate`, which turns one of the repo's starters (`templates/<framework>`) into a project, keeping only the extras asked for. `uiorg create` builds on it. The `uiorg` bin is now `bin/uiorg.js`, a two-line file that loads `dist/cli.js`, so pnpm links it in a workspace before the package is built.
