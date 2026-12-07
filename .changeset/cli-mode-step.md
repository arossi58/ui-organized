---
"@ui-organized/cli": minor
---

`theme` prints the mode pin with its next steps.

Right after the stylesheets, it now tells you to pin the theme's default mode on your page's root element, and names the page: `index.html` for Vite, `src/index.html` for the Angular CLI and `src/app.html` for SvelteKit:

```html
<html lang="en" data-theme="light">
```

Without it, the token baseline reads the page as dark, and a light theme's inverse sections came out light on light. The mode comes from the theme's own header, so a dark theme is pinned dark. A theme exported to follow the system setting is left unpinned, because pinning would stop it following.
