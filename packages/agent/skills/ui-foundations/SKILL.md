---
name: ui-foundations
description: Colour, typography, spacing, radius, elevation, tokens and theming, including dark mode and rebrands. Use to fix hardcoded values, build themes or set visual hierarchy.
---

# Foundations

## Tools

```
{{design}} token "#1a73e8" background   closest tokens to a value, for a property
{{design}} token --color-x              a token's value in every mode
{{design}} contrast <text> <background> the ratio in every mode
{{design}} theme --brand <colour>       a whole light and dark theme, checked
{{design}} audit --rule raw-color,raw-size,unknown-token,palette-class
```

## Replacing hardcoded values

The nearest value isn't always the right token. Decide what the value is *for*, then
choose the token with that role:

1. Read the property and the element. `#fff` on a page background, on a button label
   and in a border are three different tokens.
2. Take the script's suggestion if its name matches the role. If only the value
   matches, find the token with the right role even if it's a little different.
3. Between two steps, take the one its siblings use.
4. Nothing fits? Either the design is off the system, or the system has a gap. Say
   which. Never add a token silently.

White or black text on a coloured fill needs the token made for text on that fill,
because a theme may flip it.

## Colour

- Three layers: palette (`blue-600`), semantic (`text-secondary`), component.
  Interfaces use semantic. Palette steps don't change with the mode.
- One accent, spent on the main action and the current selection. If everything is
  accented, nothing is.
- Status colours mean status. Always pair them with words or an icon.
- Text needs 4.5:1. Text from 24px, or 18.7px bold, needs 3:1, and so do icons and
  the edges of controls. Check it in every mode.
- Neutrals do most of the work. Three levels of text and two or three of surface are
  enough for almost any screen.

## Type

- Choose by role: display, heading, body, caption. Always take size, line height and
  weight from the same role.
- Create hierarchy with one change at a time: size, or weight, or colour. Three at
  once reads as shouting.
- At most three sizes and two weights in one component.
- Body at 14 to 16px, with lines of 45 to 75 characters. Nothing important under 12px.
- Tabular figures for numbers that line up or change.

## Space

- Space groups things. The gap inside a group is smaller than the gap around it.
- Use the scale. If 16 feels tight and 24 loose, the problem is probably grouping.
- Padding inside a container is at least the gap between its contents.
- Let the parent own the space between children with `gap`, so components have no
  outer margins to fight.

## Radius, borders, elevation

- Nested corners: inner radius is the outer radius minus the padding between them.
- Separate with space first, then a surface change, then a border. A shadow means
  it floats above the page.
- In dark mode, raise a surface by making it lighter. Shadows barely show there.

## Icons and logos

- One icon set, one stroke width, sizes from the scale. Match the weight of the text beside it.
- Never emoji as icons: they look different on every system and are read aloud.
- Brand logos come from the brand's own file. Never redraw one from memory.

For building or changing a theme, adding modes, or a rebrand, read
[references/theming.md](references/theming.md).
