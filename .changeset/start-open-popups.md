---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Popups that are already open when the page first renders now behave the same in all four libraries, on the server too.

- **A ContextMenu that starts open no longer takes a Next.js page down (#374).** Hydrating it threw `root.getElementById is not a function`, and React threw away everything the server had rendered. The menu looked for its trigger area from the copy of itself that hydration had just taken out of the page. It now waits until it is in the page, then opens from the area's start corner as before. Svelte and Vue have the same safeguard. In Angular SSR the menu tried to measure its trigger area on the server, which logged `area.getBoundingClientRect is not a function`; it is now placed in the browser only.
- **An Angular Combobox that starts open renders cleanly on the server (#375).** It built its screen-reader announcers there, which threw `Cannot set properties of undefined (setting 'liveAnnouncer')` and cut the rest of the server's markup short, so the field had no accessible name until the browser took over. The announcers are now created in the browser only, as zag does in the other three libraries.
- **Angular's Popover, DatePicker, ColorPicker and Select leave focus on the page when they start open (#380).** They took keyboard focus as soon as the page loaded, so someone using a keyboard or a screen reader started in the middle of the page, past everything before the popup. As in React, Vue and Svelte, focus now moves in when the popup is opened: by its trigger, from the keyboard, or by `open` changing from false to true. A modal Popover still takes focus when it starts open, as zag's does.

`@ui-organized/core/context-menu` adds `withContextMenuArea`, the lookup the three Ark libraries now share.
