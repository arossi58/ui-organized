---
"@ui-organized/angular": minor
"@ui-organized/angular-blocks": patch
---

Angular apps with server rendering and `provideClientHydration()` now hydrate cleanly (#246). Before, hydration stopped with NG0500 or NG0502 (in production, a TypeError) on 39 of the 186 component pages the report tested, and the component it stopped in stayed broken: a Select opened with no options, a PinInput scrambled what was typed. Two causes:

- A part with nothing to show (an Icon whose name isn't registered, an empty FieldError, a closed Dialog) took its own element out of the page on the server too, so hydration found a comment where the template promised an element. On the server it now stays in the page, `hidden` and marked `data-absent`, and comes out in the browser as before.
- Overlays (Dialog, AlertDialog, Sheet, Drawer, Popover, Menu, ContextMenu, HoverCard, Select, Combobox, ColorPicker, DatePicker and the date inputs' popover, FloatingPanel, Tour) attach their surface to the CDK's container at the end of `<body>` when they start, on the server too, which moves part of their view where hydration doesn't look. They now carry `ngSkipHydration` on their host: after a server render the browser renders them afresh, from the same markup, and hydrates the rest of the page.
