---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Combobox draws at most 100 matches at once, in every library, and ends a longer list with a row saying "Keep typing to see more results." Typing narrows the rest. Opening one with 5,000 options took up to 6 seconds in Svelte, 2.5 in Vue, 0.8 in React and 0.4 in Angular, and each arrow key up to 0.9 seconds in Vue. It now takes under 50ms in all four (#283). A chosen option past the first 100 is still drawn, after them, so the box shows its label.

Two new props: `limit` sets how many matches are drawn (`Infinity` draws every one, as before), and `moreMessage` words the row. Core exports `limitMatches`, which all four use, with `COMBOBOX_LIMIT` and `COMBOBOX_MORE_MESSAGE`, and styles the row as `.combobox-popup__more`.

A Combobox with more than 100 options now opens showing only its first 100. To keep showing every option, set `limit={Infinity}` (Vue `:limit="Infinity"`, Angular `limit="Infinity"`). Past a few thousand options, fetch the matches from a server as the reader types.
