---
"@ui-organized/vue": patch
---

Select's hidden native `<select>`, which carries the value into a form, writes each option's label as React's does ("Canada", not "Canada > ") and marks the chosen option `selected`. Ark Vue's own appended " > " to every option, in Select and everything built on it: Calendar's month and year, ColorPicker's format, DataTable's page size, and the blocks' sorts and selects. Vue now renders that element itself, with Ark's props.
