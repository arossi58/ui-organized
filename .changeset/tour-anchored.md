---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Tour dims the whole window and points at its target on long pages.

- **All four libraries:** a step whose target was further down the page scrolled to it and left the window undimmed. The backdrop covered only the first screen of the page. It now covers the whole document, and the card paints above it.
- **Angular:** every step's card was centred on the window and the spotlight never moved. A tooltip step now scrolls its target into view, spotlights it, cuts it out of the backdrop so it can still be clicked, and places the card beside it on the step's side, with the arrow pointing at it. The card flips to the other side when there is no room, and the spotlight and card follow the target as the page scrolls or resizes. Clicking the target no longer ends the tour.

`@ui-organized/core` adds the geometry the libraries share: `tourClipPath`, `growTourRect`, `observeDocumentHeight`, `TOUR_SPOTLIGHT_OFFSET` and `TOUR_GUTTER`.
