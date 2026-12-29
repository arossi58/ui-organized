---
"@ui-organized/core": patch
"@ui-organized/table-core": patch
"@ui-organized/react-table": patch
"@ui-organized/vue-table": patch
"@ui-organized/svelte-table": patch
"@ui-organized/angular-table": patch
---

Safari no longer reports an uncaught "ResizeObserver loop completed with undelivered notifications" error from PromptInput and DataTable. PromptInput set its height inside its resize observer, and DataTable's state changes re-rendered Vue and Svelte tables there too. Both now wait for the next animation frame. PromptInput still fits its text as soon as it appears, and a DataTable reads its width, cells and scroll state at once when it mounts, so a narrow table paints as cards from its first frame in all four libraries, where it used to paint one frame as a table first. A change of width now reaches PromptInput's height, and the table's layout, one frame later. The table's horizontal scroll watcher, which each adapter had its own copy of, is now `watchHorizontalScroll` in table-core.
