# Movement tied to scrolling

Scrolling belongs to the reader. The page may answer it, never take it over.

## Which tool

| Want | Use |
| --- | --- |
| Something appears once as it arrives | `animation-timeline: view()`, or an IntersectionObserver that adds a class |
| Progress through a page, a slow drift | `animation-timeline: scroll()` or `view()` |
| A header that stays, a picture that holds while text passes | `position: sticky`. No script |
| Several steps held in place and played by scrolling | A pinned timeline in a library: [libraries.md](libraries.md) |
| Knowing which section is current | IntersectionObserver |

Never set styles from a `scroll` event. Pages scroll without waiting for scripts, so it arrives late and shakes.

## Appearing on arrival

Rest visible, and hide only inside the animation. Then a browser that can't do it, a script that fails, a print-out
and reduced motion all show the page.

```css
@keyframes arrive { from { opacity: 0; translate: 0 1.5rem; } }
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .arrive { animation: arrive linear both; animation-timeline: view(); animation-range: entry 10% entry 70%; }
  }
}
```

- The timeline goes after the `animation` shorthand, which resets it.
- All current browsers have it, some only since late 2026, so keep `@supports`.
- Give it to one or two things that matter. Every section fading up is the best-known sign of a generated page, and
  makes a reader wait for each paragraph. Never the first screen, never body text.

## A story told by scrolling

Worth it when order is the point: how something works, a before and after, a place seen step by step. It costs
the reader effort, so:

1. **Draw the stills.** One finished picture per step, good enough to print, of the same object from the same place. Most of the
   effort goes here: movement between weak drawings is a weak page. Set beside their words, they're also the version that
   reduced motion, print and a failed script get.
2. **Move from one to the next, then hold.** For the middle half of a step's scrolling nothing changes, and that's where its words
   are read. Changes happen on the way in. One picture leaves before the next arrives: two half-faded are unreadable.
3. **Keep words and picture together.** They're on screen at the same time, and about the same thing. No stretch where the drawing
   moves with nothing to read, or words pass an empty picture.
4. **Stop at every step**, at 1280 and 375, down and back up, and take a picture where its words are centred. Each has to match its still.

- Three to six steps, each about one screen of scrolling. Offer a way past for people who came for something else.
- It follows the scroll, catching up within half a second.
- Real text beside or over the picture, never drawn into it. Labels inside it stay clear of the drawing in every state.
- On a phone, pin the picture to the top half, or stack the stills.
- A link to a step lands with its words clear of the pinned picture, on the first tap after loading too: `scroll-margin-top`.

## Leave alone

- The wheel, the speed and the scrollbar. No smooth-scroll script by default: it fights the trackpad, find-in-page and
  assistive tech. If the brand insists, turn it off for reduced motion and touch.
- Snapping a whole page to sections. Snap a row of cards, with `scroll-snap-type: x proximity`.
- Sideways movement from vertical scrolling. If a row is wide, let it scroll sideways and show part of the next item.

## Check

`{{design}} look` loads the page with reduced motion on. It reports words that never appear and things that
still drift. Then press End, use find-in-page, reload halfway down, and Tab through: everything reached must be visible.
