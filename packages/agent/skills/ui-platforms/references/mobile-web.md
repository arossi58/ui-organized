# Web on phones

- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. Never limit zoom.
- Inputs at 16px or larger, or iOS zooms in on focus.
- `dvh` for full height. `interactive-widget=resizes-content` if fixed bars must sit above the keyboard.
- `env(safe-area-inset-bottom)` on anything fixed to the bottom.
- 44px targets, 8px apart. Main action low on the screen.
- `inputmode`, `enterkeyhint` and `autocomplete` on every field.
- Put hover styles in `@media (hover: hover)`, so they don't stick after a tap.
- `touch-action: manipulation` on controls. `overscroll-behavior: contain` on overlays.
- Lock the page behind a modal without losing its scroll position.
- Don't fight the browser's edge swipe with a carousel at the screen edge.
- Bottom sheet for choices, full screen for tasks. The Back button closes either.
- Fixed bars cost reading space. A site has one at most, an app its tab bar and one more. Let them shrink or hide on scroll.
- Test on a mid-range Android over slow 4G. Desktop emulation shows neither the keyboard nor the speed.

**Installed as an app (PWA)**: maskable icons, theme colour for each mode, standalone needs its own
back control, an offline page, and an invitation to install only after the app has been useful.
