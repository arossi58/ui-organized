---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`Hero`: the top of a marketing page, with a badge, a title, a lead, the main actions and media.

- **`align="center"`**, the default, centres the text and puts the media under it at every width. **`align="start"`** aligns the text to the start edge and puts the media beside it once the section is 45rem wide.
- **The title is an `h1`** unless `headingLevel` says otherwise, and it names the section unless you pass `aria-label` or `aria-labelledby`.
- **The title steps up with its container:** display-medium, display-large from 30rem and display-xlarge from 60rem. With `align="start"` it steps against its own column, so beside the media it stays a size smaller.
- **`badge`** sits above the title (a `TagGroup` or a `Tag`), and **`children`** go under the actions, for a line of proof such as avatars or a rating.
- A hero takes the section's `lg` padding by default.
