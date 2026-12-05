---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`FAQ`: a heading over a list of questions, each opening on its answer.

- **`items`** are `{ id, question, answer }`, drawn as an Accordion. Each question is a level 3 heading holding its button, under the section's level 2 title, which also names the section.
- **`layout`**: `stacked` (the default) centres the heading over the questions, held to 48rem. `split` puts the heading, and any `actions`, beside them once there is 45rem of room: in two fifths of the row, then a third from 60rem.
- **`multiple`** (true by default), **`open`**, **`defaultOpen`** and **`onOpenChange`** take and report question ids. **`accordionVariant`** picks rules between questions, one bordered box, or a card each; on a subtle band a boxed list takes the primary surface, so it stands apart.
- **`footer`** goes under the questions, such as where to ask one that isn't listed.
- blocks-core adds `blockFaqStyles` and the `BlockFaqLayout` type.
