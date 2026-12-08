---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Control icons are smaller: `CONTROL_ICON_SIZE` is now 14, 16 and 18 px for `sm`, `md` and `lg` (was 16, 20 and 24). The icon now follows the label rather than the control's height, which puts it in line with shadcn/ui at the heights the two share. At `lg` the old 24 px icon stood half again as tall as its 16 px label. Every component that reads the map changes with it: Button, Toggle, Input, Select, Combobox, SearchInput, PasswordInput, NumberField, DateField, DatePicker, DateRangeInput, ColorPicker, FileUpload, Listbox, RatingGroup, TreeView and Clipboard, plus the month and year menus in Calendar's header. Icons with a fixed size of their own, such as the clear and remove crosses and TreeView's branch chevron, are unchanged.

Spinner's `sm`, `md` and `lg` follow the same edges (14, 16 and 18 px), so a loading button's spinner still fills the icon's slot exactly. The ring stays 2 px thick. `xl` is unchanged at 40 px.
