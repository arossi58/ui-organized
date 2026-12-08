---
"@ui-organized/mcp": minor
---

The UI Organized Figma library is now linked to the components. `get_component_context` and `resolve_figma_components` resolve 118 of the library's 119 component sets by key, and `get_figma_frame` (with a `FIGMA_TOKEN`) turns a frame into real components and named tokens instead of answering `found: false`. Figma values are written in each prop's own type, so a variant of `"false"` becomes `{false}`, never the string. Where the library names a property differently from its prop, as FIGMA-PARITY documents, the frame still maps it: `FAQ`'s `list=bordered` becomes `accordionVariant="bordered"`, and `Alert`'s `dismissible` asks you to supply `onDismiss`.
