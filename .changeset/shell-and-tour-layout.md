---
"@ui-organized/core": patch
---

Three layout fixes found by building a full example app on the design system:

- **AppShell:** with `scroll="main"`, a page taller than the shell no longer squeezes the header. The header was a flex item with a fixed height that could still shrink, so tall content pulled it down to the height of its text.
- **Tour:** a step with no `target` is centred over the window, as documented. Only anchored steps were being positioned, so a centred step's card fell into normal flow wherever the tour portalled: the end of the page, below everything else. The docs and Storybook stage the Tour in a centring container, which hid it.
- **PageHeader and SectionHeader:** actions that no longer fit beside the title wrap onto as many lines as they need. They moved to their own line but kept their one-line width there, so a row of three or four controls ran past the edge of a narrow page.
