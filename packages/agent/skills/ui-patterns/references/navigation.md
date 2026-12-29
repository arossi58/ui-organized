# Navigation

**Structure**
- 3 to 7 top-level places, named as users would. Group by task, not by team.
- Side navigation suits apps with many sections. Top navigation suits sites and apps with few.
  On phones, use bottom tabs for 3 to 5 main places and a menu for the rest.
- Keep it in the same place on every page. Mark the current place with more than colour,
  and with `aria-current="page"`.
- Counts on navigation mean something to do. Cap at 99+, put them in the link's name, and clear them when seen.
- Everything has a URL: tabs, filters, open records. Back undoes the last navigation, and
  brings back the scroll position, filters and selection.
- When the page changes without loading, update the title and move focus to the new `h1`.

**Which control**
- Tabs: sibling views of the same object. Not steps, and not unrelated pages.
- Breadcrumbs: three or more levels, with the current page last and not a link.
- Steps: an ordered task with an end.
- Menu: secondary actions. If one is used constantly, take it out of the menu.
- Accordion: skimmable sections. Not for things people compare.

**Overlays**
- Dialog for a short, focused task. If it needs scrolling or another dialog, it's a page or a sheet.
- Escape and a visible control both close it. Focus returns to what opened it.
- Don't open one the user didn't ask for on arrival.

**Search**
- Visible field when search is a main way in, icon when it isn't. `/` or Cmd+K for frequent users.
- Suggest recent and popular before typing. Show results as they type, marking the match.
- Tolerate typos. Show the query, the count and the active filters with the results.
- No results: say so, repeat the query, and offer something: a wider search, a correction, an action.

**Command menu**
- An accelerator, never the only route. Show shortcuts beside the actions. Order by recency.

**Phones**
- Main actions within thumb reach. The back gesture always works.
- A hamburger hides what's in it. Don't put the main destinations there.
