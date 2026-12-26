---
"@ui-organized/angular": patch
"@ui-organized/angular-blocks": patch
---

Angular fixes that bring it back in line with React, Vue and Svelte:

- **DatePicker** (#303): clicking a day, or pressing Enter or Space on it, now picks it. In multiple mode it adds or removes the day, and in range mode it starts or ends the range. A day outside `min`/`max`, or any day in a read-only picker, is still refused. Reopening the picker moves focus to the chosen day.
- **Popups keep 8px from the window's edge** (#288), as Ark's do. This covers Tooltip, HoverCard, Popover, Menu, ContextMenu, Select, Combobox, DatePicker, ColorPicker, DateField and Tour. The test of whether a position fits now uses the same margin on all four sides, so a Select list a little wider than a full-width field opens at `bottom-start`, as in the other libraries. A ContextMenu opened near the right edge stays below or above the pointer and never moves beside it.
- **Select and Combobox lists follow the field's width while open** (#234). A list opened in a wide window and kept open while the window narrowed used to keep its first width and run off the screen.
- **Tour** (#291) starts with focus on its first control, the close button, as Ark's does. It no longer starts on the card itself.
- **Focus returns after a dialog closes** (#327). A Dialog, AlertDialog, Sheet or Drawer opened by the page through `[open]`, without a trigger part, returns focus on close to whatever had it when the dialog opened. A Menu or ContextMenu item that opens a dialog first hands focus back to the menu's trigger, so the dialog keeps focus while the menu closes and returns it to the trigger afterwards.
- **ColorPicker** (#289): the hue slider's thumb shows the pure hue, matching its track, and the alpha slider's thumb shows the colour with its transparency. Both used to show the opaque colour.
- **Editable in Safari** (#309): Cancel discards the edit again, and in `enter` and `none` modes Save keeps it. Safari does not focus a clicked button, so the field's blur saved the edit before Cancel ran, or discarded it before Save ran.
- **TagsInput** (#290) keeps showing its placeholder beside the tags.
- **`align` no longer stays on the host as an attribute** (#293). On a div, an `align` attribute is HTML's old alignment, which aligned every line of the block's text. Fixed on Message, MessageGroup, Bubble, SectionHeader, Marker, Tooltip and every block with an `align` input.
- **Careers** (#292): a job's location and type no longer carry a stray space before the separator dot.
