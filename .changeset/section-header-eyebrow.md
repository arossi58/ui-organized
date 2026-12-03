---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

SectionHeader takes an `eyebrow` and a marketing size.

- **`eyebrow`**: a word or two above the title naming the section's topic, such as "Pricing". It renders as `p.section-header__eyebrow` before the heading, in the link colour.
- **`size="lg"`**: for marketing sections. The title is display-medium and balances its lines, the description is body-large and up to 40rem wide, and the eyebrow is body-large.
- All four libraries take `eyebrow` the way they take `description`: a prop in React, Svelte and Vue, and the `[eyebrow]` input on Angular's `div[uioSectionHeader]`.
