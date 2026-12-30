---
"@ui-organized/svelte-blocks": patch
---

Svelte's TodoList keeps each task's checkbox on the task's state (#373). Since 6.5.0 a box ran one click behind once the page took the tick: the first click ticked it, the second reported the task as done again and left it ticked, and from then on each change took two clicks. The block let go of a tick a moment before the page's update arrived, and for that moment the checkbox was told the task was still open, so its native box stayed there while it showed the tick. It now waits until the page's update has arrived. The same wait applies wherever a block holds a choice for the page, such as the filters in CategoryFilters and ProductGrid.

Svelte's PageLoader with a `delay` now appears when its props are given as a spread that keeps changing (#379). Every change to the spread restarted the wait, so a page that updated more often than the delay never showed the loader. The wait now starts again only when `loading` or `delay` changes.
