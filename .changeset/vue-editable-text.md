---
"@ui-organized/vue": patch
---

Editable shows its value, and its placeholder, as text. Ark's Vue Preview part set them as `innerHTML`, so markup in the value was parsed as HTML, both in server-rendered output and in the browser, where React and Svelte show it as text. Upgrade if an Editable is ever given text you don't control. It also ends the Vue warning that `innerHTML` overrides the preview's children.
