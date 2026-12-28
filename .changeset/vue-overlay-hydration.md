---
"@ui-organized/vue": patch
---

Server-rendered Vue pages hydrate their overlays cleanly (#249). Every overlay (Dialog, Popover, Select, Tooltip, Menu and the rest, closed ones included) teleported its content to `body` during the server render too, and Vue hydrates a teleport to `body` from the first node it finds there, so each one logged a hydration mismatch and Vue kept a tree that no longer matched the page. Nuxt makes it worse: it keeps only the content teleported to `#teleports`, so the server's copy was dropped as well. The overlays now teleport once mounted, as Reka UI's do. Nothing changes in the browser, and an overlay open from the start, such as a Tooltip with `defaultOpen`, is open once the page has hydrated.
