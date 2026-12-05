---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`CallToAction`: a band that asks the reader to do one thing, usually the last before the footer.

- **`actions`** are the buttons or links that do it. **`form`** is a slot for a sign-up form, set at up to 24rem wide; what goes inside it is the caller's. With both, the form comes first.
- **`align`**: `center` (the default) stacks the heading over the actions. `start` aligns them to the start edge and, once there is 45rem of room, puts the actions and the form beside the heading at the end of the row.
- **`variant`**: `plain` sets it on the section, and `card` puts it in a tinted, rounded panel, on the band's secondary surface or, on a subtle band, its primary one.
- **`media`** goes under the heading and the actions.
- **The title names the section**, and the heading comes before the actions in the document at every alignment.
- blocks-core adds `blockCallToActionStyles`. Its token contract gains `--border-radius-06`, which core already supplies.
