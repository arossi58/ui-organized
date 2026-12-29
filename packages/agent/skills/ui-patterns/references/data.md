# Lists, tables and records

**Which shape**
- Table: comparing across attributes. List: scanning by one. Cards: visual or very mixed items.
  Board: moving through stages. Offer a choice only if people really switch.

**Tables**
- First column identifies the row and links to it. Then order by importance.
- Text aligns to the start. Numbers align to the end with tabular figures and one precision.
- Keep the header visible. Let people sort by columns where order means something, and show which is active.
- Lines or space between rows, not both. Stripes only for very wide tables.
- Truncate with a way to see the whole value. Never truncate the identifier or a number.
- An empty cell shows a dash, so it doesn't look like a failure.
- Row actions: one or two visible, the rest in a menu, also reachable without hover.
- On a phone: keep the two or three columns that matter and open the row for the rest, or
  turn rows into cards. Sideways scrolling is a last resort, with the first column fixed.

**Filtering and sorting**
- Show active filters as removable chips, with a clear-all and a result count.
- Apply at once if it's fast. Otherwise use an Apply button.
- Too many chips for one row: show what fits and "+3", which opens the rest.
- Keep filters in the URL, so a view can be shared and Back works.
- Options that would return nothing are disabled or show 0.

**Selecting and acting in bulk**
- Selecting shows a bar with the count and the actions. "Select all" says whether it means
  this page or everything.
- Report partial failure exactly: "18 archived, 2 couldn't be".

**Long lists**
- Pages when people return to a position or refer to it. "Load more" for browsing. Endless
  scroll only for feeds, never with a footer beneath.
- Render only the visible rows past a few hundred. See `ui-performance`.

**A queue of problems**
- Each problem offers the step that fixes it, not only a way to mark it seen. If a fix affects something later, show
  what, and offer to change that too.
- What's been dealt with leaves the urgent list, and says who did what and when.
- The main button changes with the problem. The list stays in view while someone acts.
- If time or place is the hard part, such as rooms, berths or shifts, show a plan of it, not only rows.

**A record**
- Header: name, status, main action. Then what people came for, then the details, then history.
- Edit in place for a single value. Use a form for values that belong together.

**Dashboards**
- Answer one question per dashboard, most important top left. Every number has a comparison,
  a unit and a date range. Each tile leads to its detail.
