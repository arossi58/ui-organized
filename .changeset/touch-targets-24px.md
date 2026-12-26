---
"@ui-organized/core": patch
---

Small buttons are now at least 24px square, the minimum pointer target in WCAG 2.2 (2.5.8). The calendar button on DateInput, DateRangeInput and DateTimeInput, PasswordInput's show/hide button and SearchInput's clear button grow from 20 to 24px wide, with their icons where they were and the text no closer to them. DatePicker's calendar button is 24px at sm, up from 22. Select's and Combobox's clear buttons grow from 20 to 24px square. A removable Tag's remove button grows from 16 to 24px square, so a removable Tag is 24px tall at sm (was 18) and md (was 22) and 2px wider; the chosen-value tags in a multiple Select or Combobox follow, and so does their "+N" count. Each Carousel indicator is a 24px button with the dot drawn inside it at its old size, so the row of dots is about twice as wide. Breadcrumb links are 24px tall, up from 21, so a breadcrumb row is 3px taller.
