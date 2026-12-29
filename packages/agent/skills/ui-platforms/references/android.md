# Android

A summary of Material Design 3, Expressive included, and Android's own design guide. Bracketed names are pages:
`{{design}} guide android <name>` opens one. Choosing a component: [android-components.md](android-components.md).
Notifications, widgets, foldables, permissions: [android-system.md](android-system.md).

Build on `androidx.compose.material3`. `androidx.compose.material` is deprecated. `(material-2)`

## Window width (breakpoints)

| dp | Panes | Navigation | Fixed pane |
| --- | --- | --- | --- |
| Compact, under 600 | 1 | Bar | |
| Medium, 600 to 839 | 1, or 2 at 50/50 if content is light | Rail; bar with 2 panes | |
| Expanded, 840 to 1199 | 2 | Rail | 360 |
| Large, 1200 to 1599 | 2 | Rail, collapsed or expanded | 412 |
| Extra-large, 1600 up | 2, at most 3 | Expanded rail | 412 |

- Measure the window, never the device. Side margins 16dp compact, 24dp above; 24dp between panes.
- Height under 480dp is compact (phone on its side): keep one pane. `NavigationSuiteScaffold` then shows a
  bar. `(window-size-classes, adaptive-navigation)`
- Swap by width: full-screen dialog to basic dialog, bottom sheet to menu, bar to rail.
- On wide touch screens, keep key actions out of the top quarter. `(breakpoints)`
- Text runs 40 to 60 characters a line. Cap the width of fields and buttons.

## Layouts (list-detail, supporting-pane, feed)

- **List-detail**: back arrow in detail only with one pane, selected row only with two. Nothing selected
  shows a placeholder. Unfolding keeps the open item.
- **Supporting pane**: below the main pane until expanded, then beside it. **Feed**: a grid that reflows.
- Pane drag handles also work by tap.

## Edge to edge (edge-to-edge, insets)

- Enforced on Android 15 when targeting 35. Call `enableEdgeToEdge()` for older versions.
- Backgrounds and scrolling content run under the bars. Inset text and controls: `Scaffold` padding,
  `safeDrawingPadding`, `imePadding`. `safeDrawingPadding` around the whole app defeats the point.
- Keep taps and drags out of the gesture insets. One status bar protection, never stacked.
- `NavigationBar` stays put on scroll; a bottom app bar may collapse. Three-button navigation then needs a
  scrim, gesture navigation stays clear.

## Back (predictive-back)

Targeting 36, the preview animation is on and `onBackPressed` is never called. Use `PredictiveBackHandler` or
components that support it. `enableOnBackInvokedCallback="false"` is a stopgap. Custom full-screen preview:
shrink the leaving screen to 90%, swap at 35% progress. Protect unsaved input.

## Colour (color)

- Pair X with on-X, X container with on-X container. `onSurface` and `onSurfaceVariant` go on any surface.
- Depth is tone: surface for the body, surface container for navigation, then low, high, highest. Tint
  overlays are deprecated, and there is no shadow by default. `(elevation)`
- `outline` marks a control's edge (3:1). `outlineVariant` is for dividers and
  decoration, never a target's only edge.
- Container colours are never text. Fixed colours ignore dark theme, so avoid them where contrast matters.
- Dynamic colour needs Android 12 and your own fallback scheme. Error stays put. Support the three
  contrast levels: standard, medium (3:1), high (7:1).

## Type (typography)

Size/line height in sp:

| | Large | Medium | Small |
| --- | --- | --- | --- |
| Display | 57/64 | 45/52 | 36/44 |
| Headline | 32/40 | 28/36 | 24/32 |
| Title | 22/28 | 16/24 | 14/20 |
| Body | 16/24 | 14/20 | 12/16 |
| Label | 14/20 | 12/16 | 11/16 |

Titles and labels are medium weight. Use `sp`. Each style has an emphasized twin for selection, unread and key actions.

## Shape (shape)

Corners in dp: 0, 4, 8, 12, 16, 20, 28, 32, 48, full. Inner radius is outer radius minus padding.

## States and targets (states, accessibility)

- Layer the content colour over the container: hover 8%, focus 10%, press 10%, drag 16%. One at a time.
- 48 by 48dp targets, even around a smaller visual: `minimumInteractiveComponentSize()` before any size
  modifier. Keyboard focus shows a ring.

## Icons (icons)

Material Symbols at 24dp, one style, weight 200 or more. Grade -25 for light icons on dark.

## Motion (motion)

- Springs replaced easing and duration. Use `MotionScheme`: expressive by default, standard for plain tools.
- Spatial springs move, size and round, and may overshoot. Effects springs fade and recolour, and never do.
- Fast for a switch, default for a sheet, slow for full screen.

## Accessibility (accessibility, semantics)

- Text 4.5:1; large text, icons and control edges 3:1. Body text is 12sp or more.
- At 200% text, buttons fit 2 lines, dialog titles 4, and bars grow taller.
- Every swipe or drag has a tap alternative, and a `customActions` entry.
- Describe purpose, not looks: "Submit", not "Submit button". Null for decoration. Each row reads uniquely.
- Set `heading()`, `Role`, `stateDescription`, `paneTitle`, and a polite `liveRegion`. On a row with a
  checkbox, make the row `toggleable` and pass the checkbox a null callback.

## Any size (android-16, android-17)

- Targeting 36, displays 600dp and wider ignore locked orientation, `resizeableActivity="false"` and aspect
  limits. Games are exempt. At 37 the opt-out is gone. Never lock portrait.
- Keep typed text, scroll and selection through rotation, folding and resizing (`rememberSaveable`).
