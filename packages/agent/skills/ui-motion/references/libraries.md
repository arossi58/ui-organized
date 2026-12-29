# Animation libraries

## Do you need one?

| Need | Use |
| --- | --- |
| Hover, press, open, close, one thing at a time | CSS transitions, `@starting-style` |
| Keep an element until its exit ends | The component library's own support, or Motion's `AnimatePresence` |
| A list reordering, a card growing into a page | View transitions, Motion's `layout`, GSAP's Flip |
| Following a finger, with speed | Motion, or the platform's gesture library |
| Many things in sequence, paused, reversed or played by scrolling | GSAP |
| Drawing or morphing a line | GSAP, or CSS on `stroke-dashoffset` for drawing |

Use what the project has. Don't add a second one, or rewrite one into another, unless asked. Components from a
design system already move: animate around them, not inside them.

## Any library

- **Undo it when the component goes**, or it runs on elements that have left and doubles on every visit.
- **Look only inside your own component**, by ref or scope. `".card"` alone finds every card in the app.
- **Start after mounting**, never while rendering on a server.
- **Take values from the project**: duration and easing from its motion tokens, set once as the library's defaults.
- **Reduced motion is a separate branch**: the finished state, set at once. The library doesn't ask by itself.
- One library moves a property. A CSS transition on the same one makes both stutter.

## GSAP

```jsx
gsap.registerPlugin(useGSAP, ScrollTrigger);          // once, outside the component

useGSAP(() => {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=1500", pin: true, scrub: 0.5 } })
      .from(".step-one", { autoAlpha: 0, y: 24 })
      .from(".step-two", { autoAlpha: 0, y: 24 });
  });
}, { scope: root });
```

- Vue and Svelte: `gsap.context(() => { … }, el)` once mounted, and `ctx.revert()` on leaving. Not needed inside `matchMedia`,
  which has its own `revert()`.
- An animation made later, in a click, isn't covered. Wrap it in `contextSafe`.
- Move with `x`, `y`, `scale` and `rotation`. `autoAlpha` also takes what's invisible out of reach.
- Sequence with a timeline, not a chain of delays. For a pointer follower, `gsap.quickTo`.
- `.from()` hides things as the script starts, so they flash if it loads late. Keep it off the first screen.
- Two `.from()` on one property fight. Use `.fromTo()`, or `immediateRender: false` on the later one.

**ScrollTrigger**
- On the timeline, never on a step inside it. Create them in page order.
- Animate what's inside a pinned element, not the element itself.
- `ScrollTrigger.refresh()` after content, images or fonts change the page's height. Resizing is handled.
- `scrub` or `toggleActions`, not both. Remove `markers`.

**SplitText**
- Only a short heading, by word or line. It names the whole for screen readers, but links inside stop being links.
- Split again when the font or width changes: `autoSplit: true`, with the animation returned from `onSplit`.

It's free with every plugin, commercially too. The licence rules out building a visual animation tool that competes
with Webflow. Mention it if that's the product.

## Motion

- `<MotionConfig reducedMotion="user">` at the root stops transforms and layout movement, and keeps fades.
- Feed `scrollYProgress` straight to `opacity` or `transform`. Going through React state renders on every frame.
