---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`Prose`: type for rich text, such as an article's body from Markdown or a CMS.

- **It styles the elements Markdown writes**: `h2`, `h3`, `h4`, `p`, `ul`, `ol`, `blockquote`, `pre`, `hr`, `table` and `figure`, as its direct children, and the items of its lists. A component placed among them, such as an Alert or a CodeBlock, keeps its own look. Links, inline code and images inside the text take Prose's look only when they have no class of their own, so a link Button or a Kbd in a sentence is left alone.
- **It owns the space between its children**, components included: more before a heading and less after one, and more around anything that isn't running text.
- **`size`** is `md` (the default), with the text in body-medium, or `lg`, in body-large, each with its headings a step or two above. Every value is a core token.
- **Links** are underlined as well as coloured, in the brand's text colour, as on Button's link intent. **Inline code and `pre`** sit on a translucent wash, so they show on a default, subtle or inverse band alike.
- **Not a section**: put it in one, ideally of width `sm`, so lines stay short enough to read. `render` swaps its `<div>` for an `<article>`, and `dangerouslySetInnerHTML` takes a CMS's sanitised HTML.
- Every rule weighs one class, so a page's own class, loaded after, overrides it.
- blocks-core adds `blockProseStyles`, the `BlockProseSize` type and `styles/prose.css`. Its token contract gains core's body and heading type tokens, `--color-surface-overlay-primary`, and three spacing and three radius steps, all of which core already supplies.
