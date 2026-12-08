---
"@ui-organized/tokens": minor
---

Text is a step heavier. Each weight token moves up one step, for headings and body alike:

| Token | Was | Now |
| --- | --- | --- |
| `--type-weight-*-default` | 400 | 500 |
| `--type-weight-*-emphasis` | 500 | 600 |
| `--type-weight-*-strong` | 600 | 700 |
| `--type-weight-*-heavy` | 700 | 800 |

`typeWeightTokens` changes with them, so the Theme Builder's starting theme and its exports (`theme.css`, `theme.json`, `fonts.ts`) carry the new values, and the Google Fonts link they print asks for Inter at `500;600;700;800`. If you load Inter yourself, add weight 800 and drop 400 unless you use it elsewhere; a weight the page doesn't load is synthesised by the browser. A theme exported from the builder keeps the weights it was exported with.
