---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

Every Marquee has a pause button, in React, Svelte, Vue and Angular, so its motion can be stopped without a pointer (WCAG 2.2.2).

- **The button** sits in the marquee's trailing corner, over the surface it fades into, and holds the marquee paused until it is pressed again. It is named "Pause marquee" and "Play marquee" by default. `pauseLabel` and `playLabel` name it for what it holds.
- **`defaultPaused`** now starts the marquee as if the button had been pressed, so the button offers Play.
- **`pauseOnInteraction`** still stops the motion while the row is hovered or focused, but only while that lasts. Pressing Play under the pointer plays it. In Angular, hover and focus no longer write the `paused` model, which is now the button's state alone.
- **Copies are inert.** The copies that fill the loop were hidden from the accessibility tree. Now they are out of the tab order too, so a link in an item is reached once.
- **Reduced motion** drops the button with the animation, since nothing moves.
- **Clipping moves to the viewport.** The root no longer clips, so the button can overhang a row shorter than itself with its whole focus ring. A consumer's style that relied on the root's `overflow: hidden` should move to `.marquee__viewport`.

core exports the default names as `MARQUEE_PAUSE_LABEL` and `MARQUEE_PLAY_LABEL`, and styles the button as `.marquee__control`.

Testimonials' marquee uses the Marquee's button in place of its own row above the cards, with the same `pauseLabel` and `playLabel`. blocks-core drops the `.block-testimonials__track` and `.block-testimonials__controls` rules.
