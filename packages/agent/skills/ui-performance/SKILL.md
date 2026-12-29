---
name: ui-performance
description: Interface speed, including layout shift, slow input, long lists, images, fonts and perceived performance. Use when a UI feels slow, janky or jumps while loading.
---

# Interface performance

Measure first. A guess about what's slow is usually wrong, and memoising the wrong thing adds cost.

| Feels like | Measure | Good |
| --- | --- | --- |
| Slow to appear | Largest Contentful Paint | Under 2.5s |
| Slow to respond | Interaction to Next Paint | Under 200ms |
| Jumps around | Cumulative Layout Shift | Under 0.1 |
| Stutters | Frames in the performance panel | 60 a second, on a mid-range phone |

Use a trace from the browser or profiler if you have the tools. If not, say the cause is a hypothesis.

## Slow to appear
- Fetch in parallel, not one after another. Render the shell and stream the slow parts.
- The largest image loads eagerly with `fetchpriority="high"`. Everything below the fold is `loading="lazy"`.
- AVIF or WebP, sized with `srcset` and `sizes`. Most slow pages are oversized images.
- Load heavy, rarely used parts on demand: editors, charts, maps, dialogs. Preload them on hover or focus.
- Import only what's used. Check for whole icon sets and date libraries.

## Jumps
- `width` and `height`, or `aspect-ratio`, on images, video, ads and embeds.
- Skeletons match the real content's size. Don't insert banners above content that's already there.
- Fonts: preload the main one, `font-display: swap`, and a fallback matched with `size-adjust`.
- `scrollbar-gutter: stable` where a scrollbar comes and goes.

## Slow to respond
- Show the press, then do the work. Break up tasks over 50ms.
- Keep typed text in local state, and defer the expensive result (`useDeferredValue`, debounce).
- Move state down, so a keystroke doesn't render the page. Subscribe to the smallest piece.
- Read layout, then write. Alternating forces the browser to recalculate each time.

## Long lists
- Past a few hundred rows, render only what's visible with the project's table or virtualiser. Keep
  find-in-page, keyboard movement and screen reader counts working (`aria-rowcount`).
- `content-visibility: auto` with `contain-intrinsic-size` is enough for long pages.

## Stutter
- Animate `transform` and `opacity`. Avoid animating blur, large shadows and filters.
- `will-change` only just before an animation, then remove it.

## When it can't be faster
Update at once and correct later. Keep old results on screen while new ones load. Show real progress.
A fast answer to "did that work?" matters more than the total time.
