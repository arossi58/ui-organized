---
"@ui-organized/vue": patch
---

Button: a link follows its href again. Every `<Button href>` rendered `download="false"`, and a browser saves a link with any `download` attribute instead of following it. An `asChild` child such as RouterLink also keeps the href it builds from `to`, which Button used to overwrite with `undefined`.
