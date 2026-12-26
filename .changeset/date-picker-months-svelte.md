---
"@ui-organized/svelte": patch
---

DatePicker shows every month `numOfMonths` asks for. Ark counted them all as on show but only the first was drawn, so a range could not reach the second month's days, and paging skipped it. Each month now has its own table, named after its month. In multiple mode the field shows every picked date as a tag, with a "+N" for those that do not fit, where it showed the first alone; the field opens the calendar, and a tag's button removes its date. With `formValue="text"` a multiple DatePicker now sends every date in one entry, `03/14/2026, 03/20/2026`, where it sent the first.
