---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
"@ui-organized/blocks-core": minor
---

SectionHeader: type hooks. Each part reads `--section-header-{eyebrow,title,description}-{font-family,font-size,font-weight,line-height,color}`, so a page can give every header its own type, at every size, without overriding the parts' classes. They are CSS only, so all four libraries have them. Nothing declares them: set them on `:root`, a page wrapper or one header, and they reach every header inside. Unset, each part keeps its size's text class exactly. core exports the list as `SECTION_HEADER_HOOKS`, and its `token-contract.json` lists them under `hooks`, apart from the tokens a theme must supply. The blocks' heading rules read the title's size and line height too, so a page's title size holds inside a block.
