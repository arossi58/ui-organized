# Expected behaviour of custom widgets

Follow the ARIA Authoring Practices. Only one item in a composite widget is in the tab order,
and arrows move within it.

| Widget | Roles | Keys |
| --- | --- | --- |
| Button | `button` | Enter, Space |
| Toggle | `button` + `aria-pressed` | Enter, Space. The label doesn't change with the state |
| Switch | `switch` + `aria-checked` | Space |
| Disclosure | `button` + `aria-expanded` | Enter, Space |
| Accordion | Heading containing a disclosure button | Enter, Space |
| Tabs | `tablist`, `tab` + `aria-selected`, `tabpanel` | Arrows move, Home and End, Tab goes to the panel |
| Menu | Button + `aria-haspopup`, `menu`, `menuitem` | Enter, Space or Down opens. Arrows, Home, End, typing a letter, Escape |
| Select-only combobox | `combobox` + `aria-expanded`, `listbox`, `option` + `aria-selected` | Down opens, arrows, Enter selects, Escape closes, typing jumps |
| Editable combobox | As above + `aria-autocomplete`, `aria-activedescendant` | Focus stays in the field. Announce the result count |
| Dialog | `dialog` + `aria-modal`, labelled by its title | Focus moves in and is kept, Escape closes, focus returns |
| Alert dialog | `alertdialog`, described by its message | As dialog. Starts on the safest action |
| Tooltip | `tooltip`, referenced by `aria-describedby` | Shows on focus and hover, Escape hides. Never interactive |
| Radio group | `radiogroup`, `radio` + `aria-checked` | Arrows move and select. Tab enters and leaves once |
| Slider | `slider` + `aria-valuenow`, `-min`, `-max`, `-valuetext` | Arrows, Page Up and Down, Home, End |
| Tree | `tree`, `treeitem` + `aria-expanded` | Right opens or goes in, Left closes or goes out, Up, Down, typing |
| Grid | `grid`, `row`, `gridcell` | Arrows between cells, Enter to edit, Escape to stop |
| Sortable column | A `button` inside the `th`, `aria-sort` on the `th` | Enter, Space. Only one column has `aria-sort` |
| Toolbar | `toolbar` with a label | Arrows between controls, Tab in and out once |
| Carousel | Labelled region, `aria-roledescription` | Previous, next and pause buttons. No movement until asked |
| Drag to reorder | Buttons, live region | Space lifts, arrows move, Space drops, Escape cancels. Also "Move up" and "Move down" |

**Navigation isn't a menu.** Site navigation is a `nav` with lists of links and disclosure
buttons. `role="menu"` promises application-menu keys.

**Fields that belong together**, native radios included, go in a `fieldset` whose `legend` is the question.

**Live regions** must exist, empty, before their text changes.

**Hiding things:** `hidden` or `display: none` from everyone. `inert` for visible but
unavailable. A visually-hidden class for screen readers only. `aria-hidden` never goes on
something that can take focus.
