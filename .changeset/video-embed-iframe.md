---
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

VideoEmbed plays embed URLs cleanly.

- **Angular:** pressing play on an embed URL (a player page, not a video file) no longer throws NG0910 and shows no player. Angular refuses to bind an iframe's `allow`, so the template now writes it out.
- **All four:** the iframe no longer sets `allowfullscreen` beside `allow`. `fullscreen` in `allow` already grants it, and Chrome logged a warning about the pair on every play.
