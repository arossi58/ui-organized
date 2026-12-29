# The finishing pass

For something that works and feels unfinished. Do it last: never polish a screen that has the wrong structure.
Change values, not behaviour, and keep each change small enough to undo.

**Edges.** Draw a line down the page. How many different left edges are there? Two or three is a system. Inset text and
full-width rules should land on the same ones.

**Optical balance.** Measure, then trust the eye for:
- a play triangle in a circle, moved towards its point by about a twelfth of its width
- a button with an icon on one side, with a little less padding on that side
- capitals and numbers in a badge, which sit high because of the space kept for descenders
- round avatars beside square thumbnails, which look smaller at the same size

**Type.** `text-wrap: balance` on headings, `pretty` on paragraphs. No single word on a last line. Large type tighter, small
type never. Digits that change or line up are tabular.

**Edges of pictures.** A pale photo on a pale page needs a 1px inside line of the text colour at about 10%. Not a coloured one.

**Things that continue.** A row that scrolls sideways shows part of the next item. A long list in a box fades or cuts mid-row, so
it doesn't look finished.

**Response.**
- Every control changes on hover, press and focus, and those three differ.
- The first tooltip waits about half a second. Its neighbours then open at once.
- A button that changes its words or shows a spinner keeps its width.
- An icon that swaps, such as copy to tick, crossfades in the same spot and changes back.
- A menu goes away faster than it came.

**Extremes.** The longest name, one item, none, 999+, a missing picture, 200% zoom.

**The rest.** The page's title and icon (`{{skills}}/ui-content/references/page-head.md`), text selection, the 404, print if anyone would.

Then take one thing away. Compare with `{{design}} look <page> --compare before`, so nothing moved that you didn't mean to.
