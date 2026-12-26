---
"@ui-organized/angular": patch
---

Angular's HoverCard handles focus as zag's does in React, Vue and Svelte (#302):

- **Keyboard focus waits for `openDelay`**, as hover does. It used to open at once, so tabbing along a line of links flashed a card at each one.
- **Blur leaves the card open while the pointer is on the trigger or the card.** Without a pointer, blur still closes it.
- **A card showing when `disabled` turns on now closes** (#295). It used to stay open, even after the pointer left.
