---
"@ui-organized/core": patch
---

TextArea no longer comes out 26px wider than its field. Its control is `width: 100%`, and without `box-sizing: border-box` its padding and border were added on top, so in a narrow column, such as CommentThread's composer, the page scrolled sideways. Each size keeps its height.
