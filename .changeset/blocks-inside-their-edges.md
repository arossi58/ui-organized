---
"@ui-organized/blocks-core": patch
---

ActivityFeed and KanbanBoard stay inside their edges. The feed's list was drawn 8px past each side of the block, and the board's column scroller 4px, so either widened the page wherever it met the edge of the screen. A feed's items, and their hover fill, now sit inside the block, so their text starts 8px in from the heading's.
