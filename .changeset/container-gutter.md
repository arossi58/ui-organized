---
"@ui-organized/blocks-core": patch
"@ui-organized/react-blocks": patch
---

`Container`: its gutter grows like a Section's. It was 20px at every width, so a Container placed between Sections sat 12px wider on each side than they did once they reached 45rem. It is now 20px, and 32px once the space it sits in is 45rem wide, and a Section's column takes the same rule, so the two line up at every width. A Container inside another, such as a narrower column in a Section, adds no gutter of its own and lines up with the content around it; before, it added 20px. A Section's column keeps its gutter wherever the Section is.
