---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

Backspace in a PinInput works the same in all four libraries (#307). On a cell with a character, it blanks that cell and stays there. On an empty cell, it moves back and blanks the one before. Previously it removed the cell's character, shifted the rest of the code left and moved back a cell, so correcting the last digit of 418023 and typing 9 sent 41809. Angular documented that shift; it now blanks too. Delete is unchanged. The rule is `pinInputBackspace` in core.
