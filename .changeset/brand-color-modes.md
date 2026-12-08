---
"@ui-organized/tokens": minor
---

A brand can come in only some colour modes. A mode of any group but Color can list the colour modes it comes in (`colorModes: ["light"]` in theme.json), and a combination it leaves out has no values in theme.json and no mode in Figma, rather than a copy nobody designed.

- **The stylesheet never breaks.** A page that asks for a combination a brand lacks gets that brand's nearest colour mode: the same scheme first, then the same contrast. Globex in Light only answers `data-brand="globex" data-theme="dark"` with its Light, inverse sections included.
- **`@ui-organized/tokens/theme-document`** adds `availableColorModes`, `isAvailable`, `resolveSelection` and `everyCombination`. `combinations`, `combinationCount`, `nestByDeps` and the per-combination coverage check skip combinations a brand lacks, so the CLI's and `@ui-organized/react-vite`'s checks only ask for the combinations a theme has.
- **The reader checks the lists:** every id has to be a colour mode, the default combination has to be one, every combination of the other groups has to share a colour mode, and a category that varies by colour mode has to vary by the brand group too. Values for a combination a brand lacks are an error.
- **Choosing modes** (`filter`, `uiorg theme --modes`) narrows the colour modes to those a folded-away brand comes in, and refuses a choice that leaves a brand with none.
