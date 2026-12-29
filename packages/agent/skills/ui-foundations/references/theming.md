# Themes and modes

A theme gives the same names new values. A mode is a value set the user or page can
switch at run time. Component code changes for neither.

## Changing a theme

1. List what's there: `{{design}} profile` shows token sources and modes.
2. Change palette and mapping, not components. If a component has to change for the new
   theme to work, it was reading the wrong token. Fix that first, as its own change.
3. Check the pairs that matter, in every mode: body text on page, secondary text on
   raised surface, label on primary button (default, hover, pressed), label on
   destructive, placeholder in field, field border on surface, focus ring on every
   surface, each status text on its tint, link on surface.
4. Look at a dense screen, a form and an overlay. Contrast numbers don't show muddiness.

## Starting from a brand colour

- `{{design}} theme --brand <colour>` does what follows, for both modes, and prints the lowest ratio of each
  kind. Its default format is the project's: `uio`, `shadcn`, `tailwind` or `css`. Merge it into an existing
  theme by hand, keeping that theme's names. Read on when building one yourself.
- Build a ramp in OKLCH: hold hue, step lightness evenly, ease chroma off at both ends.
  HSL ramps look uneven, because equal lightness in HSL isn't equal to the eye.
- The brand colour doesn't have to be the button colour. If a label on it fails
  contrast, use a darker step for fills and keep the exact brand colour for the logo.
- Tint neutrals slightly towards the brand, if at all.
- Keep status colours distinct from the brand. A red brand needs a destructive style
  that differs by more than hue.

## Adding dark mode

- It's a second mapping, not an inversion. Surfaces get lighter as they rise.
- Use off-white on near-black. Pure white on pure black glares.
- Lower the chroma of large coloured areas. Keep accents readable against dark.
- Set `color-scheme`, so scrollbars and native controls follow.
- Set the mode before first paint, from the server or a small inline script, or the page flashes.
- Images, illustrations, charts, code blocks, maps and embeds each need checking.
- Offer light, dark and system. System is the default.

## Several brands

Make brand and mode separate switches (`data-brand`, `data-theme`), and test each
combination. `contrast` does that for a pair. Brand changes accent, type and radius.
It shouldn't change layout, because then it's a different product.

## Token names

- Name the role, not the value: `surface-raised`, not `gray-50`.
- One pattern throughout: category, role, variant, state (`color-border-field-hover`).
- Add a token when two places share a reason, not merely a value.
- Renaming a token breaks people silently. Keep the old name as an alias for a release.
