---
"@ui-organized/angular": patch
---

DatePicker implements `numOfMonths`, which it accepted and ignored: the months sit side by side, each its own table named after its month, and paging, the arrow keys, Home, End and PageUp/PageDown move through them as Ark's machine does in the other three libraries. Home and End now go to the first and last day on show, as there, rather than to the ends of the week. In multiple mode the field shows every picked date as a tag, with a "+N" for those that do not fit, where it showed the first alone; the field opens the calendar, and a tag's button removes its date. With `formValue="text"` a multiple DatePicker now sends every date in one entry, `03/14/2026, 03/20/2026`. The label and control are marked `data-invalid` with an error, as Ark marks them.
