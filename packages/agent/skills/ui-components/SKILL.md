---
name: ui-components
description: Choose, build or change UI components. Covers which component fits, variants, states, composition and API design, in any design system.
---

# Components

## Which component

Work down this list and stop at the first that fits:

1. A component from the design system, varied with its own props.
2. A composition of system components.
3. A component this project already built. `{{design}} profile` lists them.
4. A new component. Say why the first three didn't work.

The system guide says where the real API lives: `references/ui-organized.md` for
UI Organized, `references/other-systems.md` for everything else. Read the
component's spec or its types before using it. Memory of an older version is the
usual source of props that don't exist.

Common confusions, in any system:

| It should | Use | Not |
| --- | --- | --- |
| Go somewhere | Link, or a button rendered as one | Button with a click handler |
| Do something now | Button | Link |
| Change a setting at once | Switch | Checkbox |
| Be collected with a form, then saved | Checkbox | Switch |
| Choose one of 2 to 5, all worth seeing | Radio group, segmented control | Select |
| Choose one of 6 or more | Select, or combobox past about 15 | Radio group |
| Switch between views of one thing | Tabs | Segmented control that filters |
| Interrupt for a decision | Dialog | Toast |
| Confirm something destructive | Alert dialog | Dialog that closes on an outside click |
| Give detail beside the page | Sheet or drawer | Dialog |
| Report the result of an action | Toast, or inline beside it | Dialog |
| Report a lasting condition | Inline alert or banner | Toast |
| Show actions on an object | Menu | Select |
| Explain on hover | Tooltip, for text nobody needs | Tooltip holding the only copy of something |

## Every state

A component isn't finished at its default state. Account for the ones that apply:

- **Interaction**: hover, focus-visible, pressed, selected, dragged, disabled.
- **Data**: empty, loading, partial, error, one item, far too many items.
- **Content**: longest real text, a third longer when translated, missing image, no value.
- **Context**: narrowest container, touch, each theme mode, reduced motion, RTL.

Loading keeps the control's size and its focus. Disabled needs a reason nearby,
because a disabled control can't explain itself. Read-only isn't disabled: full contrast, focusable, and its text can be copied.

## Changing a component

- Reach for its props, then the tokens it reads, then composition. Overriding its
  internals from outside breaks on the next release.
- Find every use first. A visual fix to a shared component is a change to every
  screen that has one.

## Designing an API

- Name props after intent (`intent="destructive"`), not looks (`color="red"`).
- Two booleans that can't both be true are one prop with named values.
- Match the names the system already uses for size, emphasis and tone.
- When callers want to rearrange the insides, offer parts or slots, not more props.
- Forward refs, native attributes and event handlers. Support controlled and
  uncontrolled use if it holds a value.
- Read every colour, size and duration from tokens, so themes reach it.
- Start with the fewest variants a real screen needs. Adding is easy, removing isn't.

For keyboard and screen reader behaviour of a custom widget, load
`ui-accessibility` before building, since it decides the structure.
