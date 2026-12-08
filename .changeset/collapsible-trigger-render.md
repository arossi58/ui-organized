---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Collapsible: a trigger projected onto your own element keeps its label and its look.

- **React: `CollapsibleTrigger` and `CollapsibleContent` keep their children with `render`.** Both discarded them, so `<CollapsibleTrigger render={<Button />}>Show more</CollapsibleTrigger>` drew an empty button. They now project the children into the element, as the Popover, Menu and Dialog triggers do.
- **A projected trigger keeps its own look** in React (`render`), Svelte (`asChild`) and Vue (`as-child`). The trigger stamped its own classes on the element: `collapsible__trigger` stripped a Button's background, border and padding, and `text-emphasis-body-large` outranked the Button's text size. The element now gets the trigger's behaviour and ARIA and the class you pass, not the trigger's classes. A projected panel still gets `collapsible__panel`, because its open and close animation depends on it.
- **A trigger styled with other classes keeps them.** The trigger's own rules now have no specificity, so `className="btn btn--ghost"` (or `class="btn …"` on Angular's `uioCollapsibleTrigger`) wins wherever the stylesheets load. Before, it depended on load order.
