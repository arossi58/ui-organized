---
name: ui-motion
description: Transitions, animation, scroll effects, gestures, GSAP or Motion code, and reduced motion. Use to add, tune or fix movement in an interface.
---

# Motion

Movement should explain something: where this came from, what changed, that it's working.
If you can't say what it explains, leave it out.

## Values

Use the project's motion tokens or its animation library if it has them. Otherwise:

| What | Duration | Easing |
| --- | --- | --- |
| Hover, press, colour | 80 to 150ms | ease-out |
| Tooltip, menu, popover | 120 to 200ms | ease-out |
| Dialog, sheet, expand | 200 to 300ms | `cubic-bezier(0.2, 0, 0, 1)` |
| Page or shared element | 250 to 400ms | the same |
| Leaving | About two thirds of arriving | ease-in |

- Bigger distance, slightly longer. Nothing people wait for goes past 400ms.
- Things people do constantly, such as keyboard shortcuts, typing and switching tabs, should
  have little motion or none.
- Springs for anything following a finger, so it can be caught and carry its speed.

## Craft

- Animate `transform` and `opacity`. Size and position cause layout on every frame. For
  expanding height, use the component's own support, or `grid-template-rows: 0fr` to `1fr`.
- Name the properties. Never `transition: all`.
- Grow from the trigger: set `transform-origin` where it came from. Start at 0.95 scale, not 0.
- Every animation can be interrupted, and reverses from where it is.
- Input is never blocked while something moves.
- Set the end state directly. Code that waits for `transitionend` hangs when motion is reduced or interrupted.
- Pause loops that are off screen or in a hidden tab.
- Stagger a list by 20 to 40ms, first few items only, and only the first time.
- Exits need the element to stay until they finish. Use the library's presence handling, or
  `@starting-style` with `transition-behavior: allow-discrete`.
- One notable moment per view. Everything else stays quiet.
- Rest in the finished state, and hide things only inside the animation. A failed script then leaves a page, not a gap.
- A transform change on a big or blurred surface still costs. Keep blur under 8px, brief, and never on a full screen.

Anything tied to scrolling: [references/scroll.md](references/scroll.md). Choosing or using a library, such as GSAP
or Motion: [references/libraries.md](references/libraries.md).

## Reduced motion

Required, not optional. Under `prefers-reduced-motion: reduce`, replace travel, scale and
parallax with a short fade or nothing. Keep feedback that carries meaning, such as progress.
Stop autoplay. Native: `accessibilityReduceMotion` (SwiftUI), `useReducedMotion` (Reanimated),
`MediaQuery.disableAnimations` (Flutter), animator duration scale (Android).

Anything that moves on its own for over 5 seconds needs a pause control. Nothing flashes more
than three times a second.

## Gestures

- Follow the finger 1:1, resist past the edge, and settle by distance *and* speed.
- Every gesture has a visible alternative.
- Leave the system's edges alone: back swipe, home bar, pull to refresh.

## Check

Slow it to 10% and look for jumps. Open and close it quickly five times. Turn on reduced
motion. Record the performance panel on a slow device if it's a large surface.
