---
"@ui-organized/svelte-blocks": patch
"@ui-organized/angular-blocks": patch
"@ui-organized/vue-blocks": patch
---

Every blocks package now exports the same blocks-core helpers. `kanbanMove`, which applies a KanbanBoard move, was missing from Svelte and Angular, though their KanbanBoard docs use it (#223). `worstServiceState` was missing from Angular (#224). `BLOCK_BREAKPOINTS` and `BLOCK_WIDTHS` were exported by React alone and are now in all four. Importing them from `@ui-organized/blocks-core` still works.
