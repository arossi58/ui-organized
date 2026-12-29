---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

A horizontal Marquee with `autoFill` recounts its copies whenever its root or its content changes width, so the track stays full after the window widens and every library draws the same number of copies (#237). The count came from a measurement zag keeps without re-rendering, so it was whatever the last render had read: a marquee drawn at 1280px and widened to 1920 kept its ten copies and left a gap, and in WebKit Vue and Svelte drew more copies than React. A marquee in a box that shrinks to fit it (an inline-block, or a flex or grid item with an auto width) is as wide as its copies, and stops gaining them once the fill sees that. A vertical Marquee keeps its first measurement, as before, and the duration is still set once, from the first measurement. Copies added later move in step with the first. The counting is shared, in the new `@ui-organized/core/marquee-fill` entry.
