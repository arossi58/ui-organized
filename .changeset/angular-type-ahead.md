---
"@ui-organized/core": patch
"@ui-organized/angular": patch
---

Angular's Select, Listbox, Menu, ContextMenu and TreeView now find an item by typing, as React's, Vue's and Svelte's do (#305). Typing a letter moves to the next item that starts with it, typing it again cycles through those items, and typing more letters within 350 ms spells out more of the name. A closed Select chooses the match without opening. While a search is in progress, Space is part of the search rather than choosing. The search is ported from zag, the state machine library underneath Ark, and is exported from `@ui-organized/core` as `typeahead`, `createTypeaheadState`, `isTypingAhead` and `isTypeaheadKey`.

The arrow keys in Angular's Select, Menu and ContextMenu now stop at the first and last items rather than wrapping round, as zag's do (#304). Home and End in those three now go to the first and last items from anywhere in the list. Before, they went one item past where the highlight was.
