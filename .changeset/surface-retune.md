---
"@ui-organized/tokens": minor
"@ui-organized/utils": minor
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Surfaces retuned to shadcn/ui's contrast, and correct for every neutral.

- Dark mode: `--color-surface-base` moves from `grey.2400` to `grey.2300`, so the page sits 1.10:1 under the cards (was 1.17:1). `--color-surface-secondary` moves from `grey.2300` to `grey.2100`, one step lighter than the cards, like shadcn's `muted`. Code blocks, table headers and Kbd now lift off a card rather than sinking into it.
- Light mode: `--color-surface-base` moves from `grey.400` to `grey.200`, a faint page under white cards. Primary and secondary are unchanged.
- Secondary is now one step toward the text colour from primary in both modes. Every text, focus and chart pair still clears its WCAG floor on all three surfaces, for every brand, neutral and tint strength.
- Tinted neutrals hold grey's lightness exactly. `generateNeutralRamp` used to darken the light steps by up to 0.02 to fit more chroma, which made a tinted light theme darker than a grey one. It now clamps chroma to the gamut instead, so every neutral produces the same surface contrast. `MAX_LIGHTNESS_GIVE` is now 0 and deprecated.
- `MIN_NEUTRAL_TINT` drops from 20% to 10% of `MAX_NEUTRAL_TINT` (0.009 to 0.0045), so the Theme Builder's tint strength goes down to 10%, about as quiet as shadcn's zinc and stone.
- CodeBlock's header rule uses a new `--code-divider` property, a translucent wash, so it stays visible on the new dark secondary.
