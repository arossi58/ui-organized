---
"@ui-organized/figma-plugin": minor
---

Brands in only some colour modes. A theme whose brand comes in Light alone imports no `Globex · Dark` mode, and the picker counts only the modes a theme has. Export reads it back the same way: delete a brand's Dark mode in Semantic and it exports in Light only, with a warning; add one and it exports in Dark too.
